/**
 * ORGANIGRAMA INSTITUCIONAL — Hospital Nacional El Salvador.
 *
 * Fuente: "ORGANIGRAMA INSTITUCIONAL - HNES 2025.pdf" (Acuerdo N.° 47 de Dirección,
 * 31/01/2025, vigente desde el 01/02/2025). Se transcribió a datos para dibujarlo
 * dentro de PULSO (componente src/components/organigrama-hnes.tsx).
 *
 * Para actualizarlo basta con editar este árbol: el mapa, el índice, la búsqueda
 * y los contadores se calculan solos.
 *  - `hijos`: dependencias jerárquicas (línea continua).
 *  - `asesoras`: unidades de staff de Dirección, dibujadas en dos columnas a los
 *    lados del tronco (como en el documento oficial).
 *  - `lateral`: órgano colegiado al costado (Consejo Estratégico de Gestión).
 *  - `punteada`: relación de coordinación (línea punteada en el documento).
 *  - `area`: color de la rama; los descendientes la heredan.
 */

export type AreaOrg =
  | "direccion"
  | "asesoras"
  | "medica"
  | "enfermeria"
  | "diagnostico"
  | "administrativa"
  | "desarrollo";

export type NodoOrgDef = {
  nombre: string;
  /** Segunda línea opcional (p. ej. "Subdirección General" en la tarjeta de Dirección). */
  sub?: string;
  area?: AreaOrg;
  punteada?: boolean;
  /** Forzar disposición de los hijos: en fila (horizontal) o en pila (vertical). */
  modo?: "fila" | "pila";
  hijos?: NodoOrgDef[];
  asesoras?: { izq: NodoOrgDef[]; der: NodoOrgDef[] };
  lateral?: NodoOrgDef;
};

export const AREAS_ORG: Record<
  AreaOrg,
  { nombre: string; oscuro: string; claro: string }
> = {
  direccion: { nombre: "Dirección", oscuro: "#5B8DEF", claro: "#2563EB" },
  asesoras: {
    nombre: "Unidades asesoras",
    oscuro: "#94A3B8",
    claro: "#64748B",
  },
  medica: {
    nombre: "Subdirección y División Médica",
    oscuro: "#38BDF8",
    claro: "#0284C7",
  },
  enfermeria: {
    nombre: "División de Enfermería",
    oscuro: "#C084FC",
    claro: "#9333EA",
  },
  diagnostico: {
    nombre: "Diagnóstico y Apoyo",
    oscuro: "#818CF8",
    claro: "#4F46E5",
  },
  administrativa: {
    nombre: "Subdirección Administrativa",
    oscuro: "#FB7185",
    claro: "#E11D48",
  },
  desarrollo: {
    nombre: "Desarrollo Profesional",
    oscuro: "#34D399",
    claro: "#059669",
  },
};

const h = (
  nombre: string,
  hijos?: NodoOrgDef[],
  extra?: Partial<NodoOrgDef>,
): NodoOrgDef => ({
  nombre,
  ...(hijos && hijos.length ? { hijos } : {}),
  ...extra,
});

export const ORGANIGRAMA_HNES: NodoOrgDef = {
  nombre: "Dirección",
  sub: "Subdirección General",
  area: "direccion",
  modo: "fila",
  lateral: h("Consejo Estratégico de Gestión", undefined, {
    punteada: true,
    area: "direccion",
  }),
  asesoras: {
    izq: [
      h(
        "Unidad Financiera Institucional",
        [h("Presupuestos"), h("Tesorería"), h("Contabilidad"), h("Archivo")],
        {
          area: "asesoras",
        },
      ),
      h(
        "Unidad Asesora de Medicamentos",
        [h("Servicio de Farmacia"), h("Almacén de Medicamentos")],
        {
          area: "asesoras",
        },
      ),
      h("Unidad Asesora de Insumos Médicos", undefined, { area: "asesoras" }),
      h("Unidad Jurídica", undefined, { area: "asesoras" }),
      h("Unidad de Epidemiología", undefined, { area: "asesoras" }),
      h("Unidad de Cumplimiento", undefined, {
        area: "asesoras",
        punteada: true,
      }),
    ],
    der: [
      h("Unidad de Auditoría Interna", undefined, { area: "asesoras" }),
      h(
        "Unidad de Planificación",
        [
          h("Área Técnica de Planificación"),
          h("Servicio de Estadística y Documentos Médicos"),
        ],
        { area: "asesoras" },
      ),
      h("Unidad de Calidad", [h("Área Técnica de Calidad")], {
        area: "asesoras",
      }),
      h("Unidad de Comunicaciones", undefined, { area: "asesoras" }),
      h(
        "Unidad de Convenios",
        [
          h("Área Administrativa de Convenios"),
          h("Hospitalización Convenios"),
          h("Unidad de Cuidados Intensivos Convenios"),
          h("Unidad de Cuidados Intermedios Convenios"),
        ],
        { area: "asesoras" },
      ),
    ],
  },
  hijos: [
    h(
      "Subdirección Médica",
      [
        h(
          "División Médica",
          [
            h("Unidad de Admisiones", [h("Máxima Urgencia")]),
            h("Departamento de Medicina Preventiva", [
              h("Infecciones Asociadas a la Atención de la Salud"),
              h("Vacunación e Inmunizaciones"),
              h("Infectología Clínica"),
            ]),
            h("Departamento de Medicina Interna", [
              h("Hospitalización Medicina Mujeres"),
              h("Hospitalización Medicina Hombres"),
              h("Sala de Procedimientos Endoscópicos"),
              h("Unidad de Terapia Sanguínea Extracorpórea"),
              h("Servicio de Cardiología"),
            ]),
            h("Departamento de Cirugía", [
              h("Hospitalización Cirugía Hombres"),
              h("Hospitalización Cirugía Mujeres"),
              h("Unidad de Anestesiología"),
              h("Centro Quirúrgico"),
            ]),
            h(
              "Departamento de Medicina Crítica",
              [
                h("Unidad de Cuidados Intensivos", [
                  h("UCI General 1"),
                  h("UCI General 2"),
                  h("UCI Aislados"),
                  h("UCI Quirúrgicas"),
                  h("UCI Cardiovascular"),
                  h("UCI Neurológica"),
                  h("UCI Extracorpórea"),
                ]),
                h("Unidad de Cuidados Intermedios", [
                  h("Unidad de Intermedios"),
                  h("Unidad de Aislados"),
                  h("Unidad de Crónicos"),
                ]),
                h("Unidad de Terapia Respiratoria"),
              ],
              { modo: "fila" },
            ),
            h("Unidad de Terapia Intervencionista Endovascular"),
            h("Unidad de Cuidados Paliativos"),
          ],
          { area: "medica" },
        ),
        h(
          "División de Enfermería",
          [h("Central de Esterilización y Equipos")],
          { area: "enfermeria" },
        ),
        h(
          "División de Servicios de Diagnóstico y Apoyo",
          [
            h("Departamento de Nutrición", [
              h("Servicio de Nutriología Clínica"),
              h("Servicio de Alimentación y Dietas"),
              h("Servicio de Nutrición Parenteral"),
            ]),
            h("Departamento de Radiología e Imágenes"),
            h("Departamento de Laboratorios", [
              h("Laboratorio Clínico"),
              h("Banco de Sangre"),
              h("Laboratorio de Biología Molecular"),
            ]),
            h("Servicio de Psicología"),
            h("Servicio de Trabajo Social"),
            h("Servicio de Fisioterapia"),
            h("Clínica de Empleados"),
          ],
          { area: "diagnostico" },
        ),
      ],
      { area: "medica", modo: "fila" },
    ),
    h(
      "Subdirección Administrativa",
      [
        h(
          "Unidad de Compras Públicas",
          [
            h("Sección Técnica"),
            h("Sección de Métodos de Compra"),
            h("Sección de Asistencia Jurídica"),
            h("Archivo"),
          ],
          { punteada: true },
        ),
        h("Departamento de Servicios Varios", [
          h("Unidad de Medio Ambiente"),
          h("Servicios Generales"),
          h("Servicio de Transporte"),
        ]),
        h("Departamento de Recursos Humanos", [
          h("Área de Gestión del Empleo y Organización del Trabajo"),
          h("Área de Relaciones Humanas y Desarrollo de Carrera"),
          h("Área de Evaluación de Rendimiento y Compensación"),
          h("Archivo"),
        ]),
        h("Departamento de Abastecimiento", [
          h("Almacén de Insumos Médicos"),
          h("Almacén de Suministros Generales"),
        ]),
        h("Departamento de Conservación y Mantenimiento", [
          h("Sección de Equipo Básico"),
          h("Sección de Planta Física"),
          h("Sección de Equipo Biomédico"),
          h("Sección de Activo Fijo"),
        ]),
        h("Departamento de Tecnología y Comunicaciones", [
          h("Sección de Mantenimiento y Soporte"),
          h("Sección de Análisis y Desarrollo de Sistemas"),
          h("Sección de Redes y Telecomunicaciones"),
          h("Sección de Conmutador"),
          h("Sección de Centro de Monitoreo y Vigilancia"),
        ]),
        h("Servicio de Lavandería", [h("Sección de Ropería")]),
        h("Unidad de Gestión Documental", undefined, { punteada: true }),
      ],
      { area: "administrativa" },
    ),
    h(
      "Unidad de Desarrollo Profesional",
      [
        h("Sección de Investigación"),
        h("Sección de Educación Continua"),
        h("Sección de Formación de Especialidades Médicas"),
      ],
      { area: "desarrollo" },
    ),
  ],
};

export const ORGANIGRAMA_VIGENCIA =
  "Acuerdo N.° 47 · vigente desde el 1 de febrero de 2025";

/**
 * Acuerdo de Dirección que oficializa este organigrama (página 1 del PDF oficial).
 * Texto transcrito; la firma y el sello son recortes del documento escaneado
 * (public/organigrama/firma-sello.png) y el escaneo completo está en
 * public/organigrama/acuerdo-47.jpg.
 */
export const ACUERDO_ORGANIGRAMA = {
  numero: "47",
  lugarFecha:
    "Distrito de San Salvador, San Salvador Centro, 31 de enero de 2025.",
  fechaCorta: "31/01/2025",
  titulo: "Actualización de organigrama",
  preambulo:
    "En uso de sus facultades legales y de conformidad al artículo sesenta y siete numeral veinte del Reglamento General de Hospitales del Ministerio de Salud, y considerando:",
  considerandos: [
    "Que los Artículos 180 Inc. Primero «Supervisión»; y Principio 16 del citado artículo; y, Art. 182 «Evaluaciones Continuas» de las Normas Técnicas de Control Interno Específicas del Hospital Nacional El Salvador; y, Art. 185 de las expresadas Normas Técnicas, «Actualización de los sistemas de control, organización y funciones», la suscrita tiene el deber de actualizar, entre otros, el Organigrama del Hospital Nacional El Salvador con base en las nuevas necesidades de servicios, la eficiencia y mejora continua en la prestación de estos y el cumplimiento de los requisitos que las normas que informan y regulan los servicios de salud pública.",
  ],
  acuerda: [
    "Actualizar el Organigrama del Hospital Nacional El Salvador, a partir del día 01 de febrero de 2025, según documento anexo, correspondiente a las Dependencias de Dirección, Dependencias de Subdirección Médica, Dependencias de División Médica, Dependencias de División de Diagnóstico y Apoyo, División de Enfermería y Dependencias de Subdirección Administrativa.",
  ],
  firmante: "Dra. Laura Estela Miranda Iraheta",
  cargo: "Directora Hospital Nacional El Salvador",
  firmaSello: "/organigrama/firma-sello.png",
  escaneo: "/organigrama/acuerdo-47.jpg",
};
