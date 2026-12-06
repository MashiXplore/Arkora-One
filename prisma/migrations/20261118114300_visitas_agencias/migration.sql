-- CreateTable
CREATE TABLE `catalogo_trabajos_visita` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(200) NOT NULL,
    `categoria` ENUM('hardware', 'software', 'general') NOT NULL DEFAULT 'hardware',
    `estado` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `catalogo_trabajos_visita_nombre_key`(`nombre`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `visitas_agencia` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `codigo` VARCHAR(40) NOT NULL,
    `agencia_id` INTEGER NOT NULL,
    `fecha_visita` DATE NOT NULL,
    `tecnico_id` INTEGER NOT NULL,
    `incluye_mant_hardware` BOOLEAN NOT NULL DEFAULT false,
    `incluye_act_software` BOOLEAN NOT NULL DEFAULT false,
    `incluye_revision` BOOLEAN NOT NULL DEFAULT false,
    `incluye_incidencia` BOOLEAN NOT NULL DEFAULT false,
    `referencia` VARCHAR(300) NULL,
    `antecedentes` TEXT NULL,
    `introduccion` TEXT NULL,
    `estado` ENUM('borrador', 'emitido', 'cerrado', 'anulado') NOT NULL DEFAULT 'borrador',
    `visita_anterior_id` INTEGER NULL,
    `escanear_agente` BOOLEAN NOT NULL DEFAULT false,
    `incluir_reporte_agente` BOOLEAN NOT NULL DEFAULT false,
    `reporte_agente_json` LONGTEXT NULL,
    `pdf_firmado_ruta` VARCHAR(255) NULL,
    `pdf_firmado_nombre` VARCHAR(200) NULL,
    `fecha_emision` DATETIME(3) NULL,
    `fecha_cierre` DATETIME(3) NULL,
    `cerrado_por_id` INTEGER NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `visitas_agencia_codigo_key`(`codigo`),
    INDEX `visitas_agencia_agencia_id_fkey`(`agencia_id`),
    INDEX `visitas_agencia_tecnico_id_fkey`(`tecnico_id`),
    INDEX `visitas_agencia_cerrado_por_id_fkey`(`cerrado_por_id`),
    INDEX `visitas_agencia_visita_anterior_id_fkey`(`visita_anterior_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `visitas_participantes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `visita_id` INTEGER NOT NULL,
    `rol` ENUM('para', 'via', 'de', 'copia') NOT NULL,
    `nombre` VARCHAR(150) NOT NULL,
    `cargo` VARCHAR(150) NULL,
    `orden` INTEGER NOT NULL DEFAULT 0,

    INDEX `visitas_participantes_visita_id_fkey`(`visita_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `visitas_equipos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `visita_id` INTEGER NOT NULL,
    `funcionario_id` INTEGER NULL,
    `funcionario_nombre` VARCHAR(150) NOT NULL,
    `funcionario_cargo` VARCHAR(150) NULL,
    `cpu_equipo_id` INTEGER NULL,
    `cpu_codigo` VARCHAR(100) NULL,
    `pantalla_equipo_id` INTEGER NULL,
    `pantalla_codigo` VARCHAR(100) NULL,
    `mant_hardware` BOOLEAN NOT NULL DEFAULT false,
    `act_software` BOOLEAN NOT NULL DEFAULT false,
    `revision` BOOLEAN NOT NULL DEFAULT false,
    `detalle_software` TEXT NULL,
    `observacion` TEXT NULL,
    `cambio_detectado` VARCHAR(255) NULL,
    `orden` INTEGER NOT NULL DEFAULT 0,

    INDEX `visitas_equipos_visita_id_fkey`(`visita_id`),
    INDEX `visitas_equipos_funcionario_id_fkey`(`funcionario_id`),
    INDEX `visitas_equipos_cpu_equipo_id_fkey`(`cpu_equipo_id`),
    INDEX `visitas_equipos_pantalla_equipo_id_fkey`(`pantalla_equipo_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `visitas_trabajos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `visita_id` INTEGER NOT NULL,
    `categoria` ENUM('hardware', 'software', 'general') NOT NULL DEFAULT 'hardware',
    `descripcion` VARCHAR(300) NOT NULL,
    `orden` INTEGER NOT NULL DEFAULT 0,

    INDEX `visitas_trabajos_visita_id_fkey`(`visita_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `visitas_recomendaciones` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `visita_id` INTEGER NOT NULL,
    `texto` TEXT NOT NULL,
    `orden` INTEGER NOT NULL DEFAULT 0,

    INDEX `visitas_recomendaciones_visita_id_fkey`(`visita_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `visitas_incidencias` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `visita_id` INTEGER NOT NULL,
    `motivo` VARCHAR(300) NOT NULL,
    `equipo_id` INTEGER NULL,
    `activo_descripcion` VARCHAR(200) NULL,
    `diagnostico` TEXT NULL,
    `solucion` TEXT NULL,
    `incidencia_id` INTEGER NULL,
    `orden` INTEGER NOT NULL DEFAULT 0,

    INDEX `visitas_incidencias_visita_id_fkey`(`visita_id`),
    INDEX `visitas_incidencias_equipo_id_fkey`(`equipo_id`),
    INDEX `visitas_incidencias_incidencia_id_fkey`(`incidencia_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `visitas_anexos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `visita_id` INTEGER NOT NULL,
    `titulo` VARCHAR(200) NOT NULL,
    `descripcion` TEXT NULL,
    `orden` INTEGER NOT NULL DEFAULT 0,

    INDEX `visitas_anexos_visita_id_fkey`(`visita_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `visitas_anexos_fotos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `anexo_id` INTEGER NOT NULL,
    `ruta_imagen` VARCHAR(255) NOT NULL,
    `orden` INTEGER NOT NULL DEFAULT 0,

    INDEX `visitas_anexos_fotos_anexo_id_fkey`(`anexo_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `visitas_agencia` ADD CONSTRAINT `visitas_agencia_agencia_id_fkey` FOREIGN KEY (`agencia_id`) REFERENCES `agencias`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `visitas_agencia` ADD CONSTRAINT `visitas_agencia_tecnico_id_fkey` FOREIGN KEY (`tecnico_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `visitas_agencia` ADD CONSTRAINT `visitas_agencia_cerrado_por_id_fkey` FOREIGN KEY (`cerrado_por_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `visitas_agencia` ADD CONSTRAINT `visitas_agencia_visita_anterior_id_fkey` FOREIGN KEY (`visita_anterior_id`) REFERENCES `visitas_agencia`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `visitas_participantes` ADD CONSTRAINT `visitas_participantes_visita_id_fkey` FOREIGN KEY (`visita_id`) REFERENCES `visitas_agencia`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `visitas_equipos` ADD CONSTRAINT `visitas_equipos_visita_id_fkey` FOREIGN KEY (`visita_id`) REFERENCES `visitas_agencia`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `visitas_equipos` ADD CONSTRAINT `visitas_equipos_funcionario_id_fkey` FOREIGN KEY (`funcionario_id`) REFERENCES `funcionarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `visitas_equipos` ADD CONSTRAINT `visitas_equipos_cpu_equipo_id_fkey` FOREIGN KEY (`cpu_equipo_id`) REFERENCES `equipos`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `visitas_equipos` ADD CONSTRAINT `visitas_equipos_pantalla_equipo_id_fkey` FOREIGN KEY (`pantalla_equipo_id`) REFERENCES `equipos`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `visitas_trabajos` ADD CONSTRAINT `visitas_trabajos_visita_id_fkey` FOREIGN KEY (`visita_id`) REFERENCES `visitas_agencia`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `visitas_recomendaciones` ADD CONSTRAINT `visitas_recomendaciones_visita_id_fkey` FOREIGN KEY (`visita_id`) REFERENCES `visitas_agencia`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `visitas_incidencias` ADD CONSTRAINT `visitas_incidencias_visita_id_fkey` FOREIGN KEY (`visita_id`) REFERENCES `visitas_agencia`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `visitas_incidencias` ADD CONSTRAINT `visitas_incidencias_equipo_id_fkey` FOREIGN KEY (`equipo_id`) REFERENCES `equipos`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `visitas_incidencias` ADD CONSTRAINT `visitas_incidencias_incidencia_id_fkey` FOREIGN KEY (`incidencia_id`) REFERENCES `incidencias`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `visitas_anexos` ADD CONSTRAINT `visitas_anexos_visita_id_fkey` FOREIGN KEY (`visita_id`) REFERENCES `visitas_agencia`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `visitas_anexos_fotos` ADD CONSTRAINT `visitas_anexos_fotos_anexo_id_fkey` FOREIGN KEY (`anexo_id`) REFERENCES `visitas_anexos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
