-- AlterTable: agregar correlativo independiente INF-1000+ en informes
ALTER TABLE `informes`
  ADD COLUMN `numero_informe` VARCHAR(30) NULL,
  ADD UNIQUE INDEX `informes_numero_informe_key` (`numero_informe`);
