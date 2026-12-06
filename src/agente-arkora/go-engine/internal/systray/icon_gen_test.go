package systray

import (
	"bytes"
	"encoding/binary"
	"os"
	"path/filepath"
	"testing"
)

// BuildDefault64x64IconDIB genera un icono 64x64 BGRA de 32 bits (16936 bytes exactos)
// con un marcador único en biXPelsPerMeter (0x41524B4F = "ARKO") para que el backend de Node.js
// pueda inyectar dinámicamente los píxeles del Logo del Sistema dentro del ejecutable .exe.
func BuildDefault64x64IconDIB() []byte {
	const width = 64
	const height = 64
	const xorSize = width * height * 4
	const andSize = (width * height) / 8
	buf := new(bytes.Buffer)

	// BITMAPINFOHEADER (40 bytes)
	_ = binary.Write(buf, binary.LittleEndian, uint32(40))        // biSize
	_ = binary.Write(buf, binary.LittleEndian, int32(width))      // biWidth
	_ = binary.Write(buf, binary.LittleEndian, int32(height*2))   // biHeight (XOR + AND)
	_ = binary.Write(buf, binary.LittleEndian, uint16(1))         // biPlanes
	_ = binary.Write(buf, binary.LittleEndian, uint16(32))        // biBitCount
	_ = binary.Write(buf, binary.LittleEndian, uint32(0))         // biCompression (BI_RGB)
	_ = binary.Write(buf, binary.LittleEndian, uint32(xorSize))   // biSizeImage
	_ = binary.Write(buf, binary.LittleEndian, int32(0x41524B4F)) // biXPelsPerMeter = "ARKO" magic
	_ = binary.Write(buf, binary.LittleEndian, int32(0x52415449)) // biYPelsPerMeter = "RATI" magic
	_ = binary.Write(buf, binary.LittleEndian, uint32(0))         // biClrUsed
	_ = binary.Write(buf, binary.LittleEndian, uint32(0))         // biClrImportant

	// Píxeles BGRA (bottom-up: fila 0 es la inferior, fila 63 es la superior)
	pixels := make([]byte, xorSize)
	for y := 0; y < height; y++ {
		for x := 0; x < width; x++ {
			// Bordes redondeados (radio 12)
			dx, dy := 0, 0
			if x < 12 {
				dx = 12 - x
			} else if x >= width-12 {
				dx = x - (width - 13)
			}
			if y < 12 {
				dy = 12 - y
			} else if y >= height-12 {
				dy = y - (height - 13)
			}
			idx := (y*width + x) * 4
			if dx*dx+dy*dy > 144 {
				// Transparente fuera de la esquina redondeada
				pixels[idx+0] = 0
				pixels[idx+1] = 0
				pixels[idx+2] = 0
				pixels[idx+3] = 0
				continue
			}

			// Gradiente azul/cian corporativo Arkora
			b := uint8(235)
			g := uint8(99 + (y*80)/height)
			r := uint8(37 - (y*20)/height)
			a := uint8(255)

			// Dibujar letra "A" blanca estilizada en el centro
			rowTop := height - 1 - y // 0 arriba, 63 abajo
			isWhite := false
			if rowTop >= 14 && rowTop <= 50 {
				// Piernas de la A
				center := 31.5
				spread := float64(rowTop-14) * 0.42
				leftLeg := center - spread
				rightLeg := center + spread
				if (float64(x) >= leftLeg-3.2 && float64(x) <= leftLeg+3.2) ||
					(float64(x) >= rightLeg-3.2 && float64(x) <= rightLeg+3.2) {
					isWhite = true
				}
				// Barra transversal de la A
				if rowTop >= 35 && rowTop <= 40 && float64(x) >= leftLeg && float64(x) <= rightLeg {
					isWhite = true
				}
			}

			if isWhite {
				pixels[idx+0] = 255
				pixels[idx+1] = 255
				pixels[idx+2] = 255
				pixels[idx+3] = 255
			} else {
				pixels[idx+0] = b
				pixels[idx+1] = g
				pixels[idx+2] = r
				pixels[idx+3] = a
			}
		}
	}
	buf.Write(pixels)

	// Máscara AND (512 bytes en 0 = opaco controlado por canal alfa)
	andMask := make([]byte, andSize)
	buf.Write(andMask)

	return buf.Bytes()
}

// BuildAMD64ResourceSyso construye el objeto COFF .syso con RT_ICON (3) y RT_GROUP_ICON (14)
// compatible con el enlazador PE de Go en windows/amd64.
func BuildAMD64ResourceSyso(dib []byte) []byte {
	rsrc := new(bytes.Buffer)

	// Estructura del árbol de recursos (.rsrc):
	// Offset 0: Root Directory (16 bytes) + 2 entries (RT_ICON=3, RT_GROUP_ICON=14) (16 bytes) = 32 bytes
	// Offset 32: Dir RT_ICON (16 bytes) + 1 entry (ID=1) (8 bytes) = 24 bytes (32..56)
	// Offset 56: Dir RT_GROUP_ICON (16 bytes) + 1 entry (ID=1) (8 bytes) = 24 bytes (56..80)
	// Offset 80: Dir Lang RT_ICON (16 bytes) + 1 entry (0x0409) (8 bytes) = 24 bytes (80..104)
	// Offset 104: Dir Lang RT_GROUP_ICON (16 bytes) + 1 entry (0x0409) (8 bytes) = 24 bytes (104..128)
	// Offset 128: DataEntry RT_ICON (16 bytes) -> OffsetToData at offset 128 (128..144)
	// Offset 144: DataEntry RT_GROUP_ICON (16 bytes) -> OffsetToData at offset 144 (144..160)
	// Offset 160: GRPICONDIR + GRPICONDIRENTRY (20 bytes + 4 padding = 24 bytes) (160..184)
	// Offset 184: DIB data (16936 bytes)

	writeDir := func(numNamed, numId uint16) {
		_ = binary.Write(rsrc, binary.LittleEndian, uint32(0)) // Characteristics
		_ = binary.Write(rsrc, binary.LittleEndian, uint32(0)) // TimeDateStamp
		_ = binary.Write(rsrc, binary.LittleEndian, uint16(0)) // MajorVersion
		_ = binary.Write(rsrc, binary.LittleEndian, uint16(0)) // MinorVersion
		_ = binary.Write(rsrc, binary.LittleEndian, numNamed)
		_ = binary.Write(rsrc, binary.LittleEndian, numId)
	}
	writeEntry := func(id uint32, offset uint32, isSubdir bool) {
		_ = binary.Write(rsrc, binary.LittleEndian, id)
		if isSubdir {
			offset |= 0x80000000
		}
		_ = binary.Write(rsrc, binary.LittleEndian, offset)
	}

	// Offset 0: Root
	writeDir(0, 2)
	writeEntry(3, 32, true)  // RT_ICON -> offset 32
	writeEntry(14, 56, true) // RT_GROUP_ICON -> offset 56

	// Offset 32: RT_ICON subdir
	writeDir(0, 1)
	writeEntry(1, 80, true) // ID 1 -> offset 80

	// Offset 56: RT_GROUP_ICON subdir
	writeDir(0, 1)
	writeEntry(1, 104, true) // ID 1 -> offset 104

	// Offset 80: RT_ICON lang
	writeDir(0, 1)
	writeEntry(0x0409, 128, false) // DataEntry at 128

	// Offset 104: RT_GROUP_ICON lang
	writeDir(0, 1)
	writeEntry(0x0409, 144, false) // DataEntry at 144

	// Offset 128: DataEntry RT_ICON
	_ = binary.Write(rsrc, binary.LittleEndian, uint32(184))       // OffsetToData (relocated)
	_ = binary.Write(rsrc, binary.LittleEndian, uint32(len(dib)))  // Size
	_ = binary.Write(rsrc, binary.LittleEndian, uint32(0))         // CodePage
	_ = binary.Write(rsrc, binary.LittleEndian, uint32(0))         // Reserved

	// Offset 144: DataEntry RT_GROUP_ICON
	_ = binary.Write(rsrc, binary.LittleEndian, uint32(160))       // OffsetToData (relocated)
	_ = binary.Write(rsrc, binary.LittleEndian, uint32(20))        // Size (6 + 14)
	_ = binary.Write(rsrc, binary.LittleEndian, uint32(0))         // CodePage
	_ = binary.Write(rsrc, binary.LittleEndian, uint32(0))         // Reserved

	// Offset 160: GRPICONDIR (6 bytes) + GRPICONDIRENTRY (14 bytes) + 4 bytes padding = 24 bytes
	_ = binary.Write(rsrc, binary.LittleEndian, uint16(0))         // idReserved
	_ = binary.Write(rsrc, binary.LittleEndian, uint16(1))         // idType (1 = icon)
	_ = binary.Write(rsrc, binary.LittleEndian, uint16(1))         // idCount (1)
	rsrc.WriteByte(64)                                             // bWidth
	rsrc.WriteByte(64)                                             // bHeight
	rsrc.WriteByte(0)                                              // bColorCount
	rsrc.WriteByte(0)                                              // bReserved
	_ = binary.Write(rsrc, binary.LittleEndian, uint16(1))         // wPlanes
	_ = binary.Write(rsrc, binary.LittleEndian, uint16(32))        // wBitCount
	_ = binary.Write(rsrc, binary.LittleEndian, uint32(len(dib)))  // dwBytesInRes
	_ = binary.Write(rsrc, binary.LittleEndian, uint16(1))         // nID = 1
	_ = binary.Write(rsrc, binary.LittleEndian, uint32(0))         // 4-byte align padding

	// Offset 184: DIB icon bytes
	rsrc.Write(dib)

	rsrcBytes := rsrc.Bytes()

	// Ahora construimos el archivo COFF (.syso):
	// FileHeader (20) + SectionHeader (40) = 60
	// RawData: len(rsrcBytes) en offset 60
	// Relocations: 2 * 10 = 20 bytes en offset 60 + len(rsrcBytes)
	// SymbolTable: 1 symbol (18 bytes) + StringTable (4 bytes) en offset 60 + len(rsrcBytes) + 20
	rawOffset := uint32(60)
	relocOffset := rawOffset + uint32(len(rsrcBytes))
	symOffset := relocOffset + 20

	coff := new(bytes.Buffer)
	// IMAGE_FILE_HEADER (20 bytes)
	_ = binary.Write(coff, binary.LittleEndian, uint16(0x8664)) // Machine = AMD64
	_ = binary.Write(coff, binary.LittleEndian, uint16(1))      // NumberOfSections = 1
	_ = binary.Write(coff, binary.LittleEndian, uint32(0))      // TimeDateStamp
	_ = binary.Write(coff, binary.LittleEndian, symOffset)      // PointerToSymbolTable
	_ = binary.Write(coff, binary.LittleEndian, uint32(1))      // NumberOfSymbols = 1
	_ = binary.Write(coff, binary.LittleEndian, uint16(0))      // SizeOfOptionalHeader
	_ = binary.Write(coff, binary.LittleEndian, uint16(0x0104)) // Characteristics

	// IMAGE_SECTION_HEADER (40 bytes)
	secName := [8]byte{'.', 'r', 's', 'r', 'c', 0, 0, 0}
	coff.Write(secName[:])
	_ = binary.Write(coff, binary.LittleEndian, uint32(0))              // VirtualSize
	_ = binary.Write(coff, binary.LittleEndian, uint32(0))              // VirtualAddress
	_ = binary.Write(coff, binary.LittleEndian, uint32(len(rsrcBytes))) // SizeOfRawData
	_ = binary.Write(coff, binary.LittleEndian, rawOffset)              // PointerToRawData
	_ = binary.Write(coff, binary.LittleEndian, relocOffset)            // PointerToRelocations
	_ = binary.Write(coff, binary.LittleEndian, uint32(0))              // PointerToLinenumbers
	_ = binary.Write(coff, binary.LittleEndian, uint16(2))              // NumberOfRelocations = 2
	_ = binary.Write(coff, binary.LittleEndian, uint16(0))              // NumberOfLinenumbers
	_ = binary.Write(coff, binary.LittleEndian, uint32(0x40000040))     // Characteristics

	// Section Data
	coff.Write(rsrcBytes)

	// 2 Relocations (10 bytes each): IMAGE_REL_AMD64_ADDR32NB = 3
	// Reloc 1: Offset 128 (RT_ICON DataEntry.OffsetToData)
	_ = binary.Write(coff, binary.LittleEndian, uint32(128))
	_ = binary.Write(coff, binary.LittleEndian, uint32(0)) // SymbolTableIndex = 0
	_ = binary.Write(coff, binary.LittleEndian, uint16(3)) // IMAGE_REL_AMD64_ADDR32NB
	// Reloc 2: Offset 144 (RT_GROUP_ICON DataEntry.OffsetToData)
	_ = binary.Write(coff, binary.LittleEndian, uint32(144))
	_ = binary.Write(coff, binary.LittleEndian, uint32(0)) // SymbolTableIndex = 0
	_ = binary.Write(coff, binary.LittleEndian, uint16(3)) // IMAGE_REL_AMD64_ADDR32NB

	// Symbol Table (1 symbol = 18 bytes)
	coff.Write(secName[:])                                 // Name: ".rsrc\0\0\0"
	_ = binary.Write(coff, binary.LittleEndian, uint32(0)) // Value = 0
	_ = binary.Write(coff, binary.LittleEndian, int16(1))  // SectionNumber = 1
	_ = binary.Write(coff, binary.LittleEndian, uint16(0)) // Type = 0
	coff.WriteByte(3)                                      // StorageClass = IMAGE_SYM_CLASS_STATIC (3)
	coff.WriteByte(0)                                      // NumberOfAuxSymbols = 0

	// String Table (4 bytes = size 4)
	_ = binary.Write(coff, binary.LittleEndian, uint32(4))

	return coff.Bytes()
}

func TestGenerateSysoFiles(t *testing.T) {
	dib := BuildDefault64x64IconDIB()
	if len(dib) != 16936 {
		t.Fatalf("expected 16936 bytes DIB, got %d", len(dib))
	}
	syso := BuildAMD64ResourceSyso(dib)
	agentSyso := filepath.Join("..", "..", "cmd", "arkora-agent", "rsrc_windows_amd64.syso")
	nodeSyso := filepath.Join("..", "..", "cmd", "arkora-node", "rsrc_windows_amd64.syso")
	if err := os.WriteFile(agentSyso, syso, 0644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(nodeSyso, syso, 0644); err != nil {
		t.Fatal(err)
	}
}

