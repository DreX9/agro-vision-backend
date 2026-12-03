-- CreateEnum
CREATE TYPE "actividades"."estados_subactividad" AS ENUM ('PENDIENTE', 'COMPLETADA', 'CANCELADA');

-- CreateTable
CREATE TABLE "actividades"."sub_actividades" (
    "id" UUID NOT NULL,
    "actividad_id" UUID NOT NULL,
    "operador_id" UUID NOT NULL,
    "descripcion" TEXT NOT NULL,
    "estado" "actividades"."estados_subactividad" NOT NULL DEFAULT 'PENDIENTE',
    "fecha_completado" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" UUID,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "updated_by" UUID,

    CONSTRAINT "sub_actividades_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sub_actividades_actividad_id_idx" ON "actividades"."sub_actividades"("actividad_id");

-- CreateIndex
CREATE INDEX "sub_actividades_operador_id_idx" ON "actividades"."sub_actividades"("operador_id");

-- CreateIndex
CREATE INDEX "sub_actividades_estado_idx" ON "actividades"."sub_actividades"("estado");

-- AddForeignKey
ALTER TABLE "actividades"."sub_actividades" ADD CONSTRAINT "sub_actividades_actividad_id_fkey" FOREIGN KEY ("actividad_id") REFERENCES "actividades"."actividades_agricolas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actividades"."sub_actividades" ADD CONSTRAINT "sub_actividades_operador_id_fkey" FOREIGN KEY ("operador_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
