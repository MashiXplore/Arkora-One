-- CreateTable
CREATE TABLE `app_movil_versiones` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `version_nombre` VARCHAR(30) NOT NULL,
    `version_codigo` INTEGER NOT NULL,
    `archivo_ruta` VARCHAR(255) NOT NULL,
    `archivo_nombre` VARCHAR(180) NOT NULL,
    `tamano_bytes` INTEGER NOT NULL,
    `sha256` VARCHAR(64) NOT NULL,
    `notas` LONGTEXT NULL,
    `obligatoria` BOOLEAN NOT NULL DEFAULT false,
    `activa` BOOLEAN NOT NULL DEFAULT true,
    `descargas` INTEGER NOT NULL DEFAULT 0,
    `subido_por` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `app_movil_versiones_version_codigo_key`(`version_codigo`),
    INDEX `app_movil_versiones_subido_por_fkey`(`subido_por`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `dispositivos_moviles` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `device_id` VARCHAR(120) NOT NULL,
    `nombre_equipo` VARCHAR(150) NULL,
    `marca_modelo` VARCHAR(150) NULL,
    `android_version` VARCHAR(50) NULL,
    `app_version` VARCHAR(30) NULL,
    `ip_ultimo` VARCHAR(60) NULL,
    `ultimo_acceso` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `revocado` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `dispositivos_moviles_user_id_fkey`(`user_id`),
    UNIQUE INDEX `dispositivos_moviles_user_id_device_id_key`(`user_id`, `device_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sesiones_moviles` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `dispositivo_id` INTEGER NOT NULL,
    `refresh_hash` VARCHAR(128) NOT NULL,
    `expira_en` DATETIME(3) NOT NULL,
    `revocada_en` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `sesiones_moviles_refresh_hash_key`(`refresh_hash`),
    INDEX `sesiones_moviles_dispositivo_id_fkey`(`dispositivo_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `configuraciones_sistema` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `clave` VARCHAR(80) NOT NULL,
    `valor_json` LONGTEXT NOT NULL,
    `updated_by` INTEGER NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `configuraciones_sistema_clave_key`(`clave`),
    INDEX `configuraciones_sistema_updated_by_fkey`(`updated_by`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `app_movil_versiones` ADD CONSTRAINT `app_movil_versiones_subido_por_fkey` FOREIGN KEY (`subido_por`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `dispositivos_moviles` ADD CONSTRAINT `dispositivos_moviles_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sesiones_moviles` ADD CONSTRAINT `sesiones_moviles_dispositivo_id_fkey` FOREIGN KEY (`dispositivo_id`) REFERENCES `dispositivos_moviles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `configuraciones_sistema` ADD CONSTRAINT `configuraciones_sistema_updated_by_fkey` FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
