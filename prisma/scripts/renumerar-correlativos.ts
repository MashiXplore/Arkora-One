// prisma/scripts/renumerar-correlativos.ts
// Renumeración segura en 2 fases de Órdenes (ORD-1000+) e Informes (INF-1000+)
// Respeta @unique y ordena cronológicamente (fecha ASC, id ASC)

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const ordenes = await prisma.orden.findMany({
    orderBy: [{ fecha: 'asc' }, { id: 'asc' }],
    select: { id: true, numero_orden: true },
  });

  const informes = await prisma.informe.findMany({
    orderBy: [{ fecha: 'asc' }, { id: 'asc' }],
    select: { id: true, numero_informe: true },
  });

  console.log(`Renumerando ${ordenes.length} órdenes e ${informes.length} informes...`);

  await prisma.$transaction(async (tx) => {
    // Fase 1: prefijo temporal para evitar colisiones con @unique
    for (const o of ordenes) {
      await tx.orden.update({
        where: { id: o.id },
        data: { numero_orden: `TMP-ORD-${o.id}` },
      });
    }
    for (const inf of informes) {
      await tx.informe.update({
        where: { id: inf.id },
        data: { numero_informe: `TMP-INF-${inf.id}` },
      });
    }

    // Fase 2: correlativos definitivos desde 1000
    for (let i = 0; i < ordenes.length; i++) {
      const nuevo = `ORD-${1000 + i}`;
      await tx.orden.update({
        where: { id: ordenes[i].id },
        data: { numero_orden: nuevo },
      });
      console.log(`ORD id=${ordenes[i].id}: ${ordenes[i].numero_orden} -> ${nuevo}`);
    }
    for (let i = 0; i < informes.length; i++) {
      const nuevo = `INF-${1000 + i}`;
      await tx.informe.update({
        where: { id: informes[i].id },
        data: { numero_informe: nuevo },
      });
      console.log(`INF id=${informes[i].id}: ${informes[i].numero_informe ?? 'NULL'} -> ${nuevo}`);
    }
  });

  console.log('Renumeración completada exitosamente.');
}

main()
  .catch((err) => {
    console.error('Error en renumeración:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
