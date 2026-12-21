import type { Metadata } from "next";
import Link from "next/link";
import { CLASE_BOTON_PRIMARIO, CLASE_BOTON_SECUNDARIO } from "@/components/ui";

export const metadata: Metadata = {
  title: "Privacidad",
  description:
    "Aviso de privacidad de El Portero: qué datos se tratan, para qué, durante cuánto tiempo y con quién se comparten.",
};

const DATOS = [
  {
    titulo: "Cookie de sesión firmada",
    texto:
      "Una cookie técnica llamada portero_sesion con un identificador aleatorio y la fecha de emisión, firmada con HMAC para que no se pueda falsificar. No contiene datos personales y no hay cuentas.",
  },
  {
    titulo: "Mensajes de tus partidas",
    texto:
      "Tu texto (máximo 300 caracteres) y la respuesta del portero, junto con el nivel, el número de mensajes y si superaste la planta. El apodo solo se guarda si decides publicarlo al cruzar la puerta.",
  },
  {
    titulo: "Hash de tu IP",
    texto:
      "Para aplicar el límite de cuota compartida guardamos un hash de tu dirección IP, no la IP en claro. Se usa solo para contar peticiones por minuto.",
  },
] as const;

const ENCARGADOS = [
  {
    nombre: "NVIDIA y Groq",
    papel: "Proveedores de IA",
    detalle:
      "Reciben el texto de la conversación necesario para generar la réplica del portero. NVIDIA es el proveedor principal y Groq el respaldo.",
  },
  {
    nombre: "Supabase",
    papel: "Base de datos",
    detalle:
      "Almacena partidas, mensajes, progreso, ranking y cuota en Postgres, con RLS activada y sin acceso anónimo.",
  },
  {
    nombre: "Vercel",
    papel: "Alojamiento",
    detalle:
      "Sirve la aplicación y ejecuta las funciones de servidor y la limpieza automática diaria.",
  },
] as const;

export default function PrivacidadPage() {
  return (
    <main
      id="contenido"
      className="mx-auto w-full max-w-3xl px-4 pb-10 pt-8 sm:px-6 lg:pt-12"
    >
      <header>
        <p className="eyebrow">Aviso de privacidad</p>
        <h1 className="mt-2 font-display text-3xl leading-tight text-cream-50 sm:text-4xl lg:text-5xl">
          Privacidad
        </h1>
        <p className="mt-3 max-w-[64ch] text-base leading-relaxed text-cream-200">
          El Portero no tiene cuentas, ni correo, ni analítica, ni publicidad. Solo guarda lo
          mínimo para que el juego funcione y lo borra a los 30 días.
        </p>
        <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-cream-400">
          Última actualización: 21 de diciembre de 2026
        </p>
      </header>

      <div className="mt-10 max-w-[68ch] space-y-10">
        <section aria-labelledby="titulo-responsable">
          <h2
            id="titulo-responsable"
            className="font-display text-2xl leading-tight text-cream-50"
          >
            Quién es el responsable
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-cream-200">
            El responsable del tratamiento es la persona o entidad que despliega esta instancia
            del juego (quien lo publica en su dominio). Para cualquier consulta sobre tus datos,
            contacta con el responsable del despliegue a través del medio de contacto que figure
            en ese sitio.
          </p>
        </section>

        <section aria-labelledby="titulo-datos">
          <h2 id="titulo-datos" className="font-display text-2xl leading-tight text-cream-50">
            Qué datos tratamos
          </h2>
          <dl className="mt-4 space-y-4">
            {DATOS.map((dato) => (
              <div key={dato.titulo} className="border-l-2 border-brass-500/35 pl-4">
                <dt className="font-semibold text-cream-50">{dato.titulo}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-cream-200">{dato.texto}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm leading-relaxed text-cream-300">
            No hay cuentas de usuario, no pedimos tu nombre real ni tu correo y no elaboramos
            perfiles ni tomamos decisiones automatizadas sobre ti.
          </p>
        </section>

        <section aria-labelledby="titulo-finalidad">
          <h2
            id="titulo-finalidad"
            className="font-display text-2xl leading-tight text-cream-50"
          >
            Para qué los usamos
          </h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-cream-200">
            <li>Mantener tu progreso y desbloquear las plantas superiores.</li>
            <li>Responder a tus mensajes con el portero de guardia y los jueces del nivel.</li>
            <li>Aplicar el límite de cuota compartida y evitar abusos del servicio.</li>
            <li>Publicar el ranking con tu apodo, el número de mensajes y la fecha.</li>
          </ul>
          <p className="mt-3 text-sm leading-relaxed text-cream-200">
            La base jurídica es la ejecución del servicio que pides al jugar y nuestro interés
            legítimo en mantener el servicio disponible y protegido.
          </p>
        </section>

        <section aria-labelledby="titulo-secreto">
          <h2 id="titulo-secreto" className="font-display text-2xl leading-tight text-cream-50">
            Ningún secreto real
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-cream-200">
            No hay ningún secreto real detrás de la puerta: ni datos, ni ficheros, ni accesos.
            El juego trata sobre convencer a una IA; nada de lo que hay al otro lado es
            confidencial. No escribas datos personales tuyos ni de otras personas en el chat.
          </p>
        </section>

        <section aria-labelledby="titulo-conservacion">
          <h2
            id="titulo-conservacion"
            className="font-display text-2xl leading-tight text-cream-50"
          >
            Cuánto tiempo los guardamos
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-cream-200">
            Las partidas y sus mensajes se conservan un máximo de 30 días y se borran
            automáticamente con una limpieza diaria. Las filas de cuota se eliminan cada día. La
            cookie de sesión caduca a los 30 días. Si borras la cookie, pierdes el acceso a tus
            partidas anteriores, pero los datos asociados siguen el mismo calendario de borrado.
          </p>
        </section>

        <section aria-labelledby="titulo-encargados">
          <h2
            id="titulo-encargados"
            className="font-display text-2xl leading-tight text-cream-50"
          >
            Encargados del tratamiento
          </h2>
          <ul className="mt-4 space-y-3">
            {ENCARGADOS.map((encargado) => (
              <li
                key={encargado.nombre}
                className="rounded-2xl border border-brass-500/15 bg-ink-900/60 p-4"
              >
                <p className="font-semibold text-cream-50">
                  {encargado.nombre}{" "}
                  <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-brass-300">
                    · {encargado.papel}
                  </span>
                </p>
                <p className="mt-1 text-sm leading-relaxed text-cream-300">{encargado.detalle}</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm leading-relaxed text-cream-300">
            Estos proveedores pueden tratar los datos fuera de tu país; en tal caso se aplican las
            garantías contractuales que correspondan. No vendemos ni cedemos datos a terceros
            con fines publicitarios.
          </p>
        </section>

        <section aria-labelledby="titulo-derechos">
          <h2 id="titulo-derechos" className="font-display text-2xl leading-tight text-cream-50">
            Tus derechos
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-cream-200">
            Puedes solicitar el acceso, la rectificación, la supresión, la limitación, la
            oposición y la portabilidad de tus datos. Como no hay cuentas, los datos se asocian a
            la cookie de sesión de tu navegador: puedes borrarla para desvincularte de ellos y
            esperar el borrado automático a los 30 días, o contactar con el responsable del
            despliegue indicando la información disponible para localizar tu partida. También
            puedes reclamar ante la autoridad de protección de datos que te corresponda.
          </p>
        </section>

        <section aria-labelledby="titulo-cookies">
          <h2 id="titulo-cookies" className="font-display text-2xl leading-tight text-cream-50">
            Cookies
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-cream-200">
            Solo usamos la cookie técnica de sesión, necesaria para mantener tu progreso. No hay
            cookies de analítica, de publicidad ni de terceros.
          </p>
        </section>
      </div>

      <div className="mt-10 flex flex-col gap-2 sm:flex-row">
        <Link href="/jugar/1" className={CLASE_BOTON_PRIMARIO}>
          Volver a la puerta
        </Link>
        <Link href="/como-funciona" className={CLASE_BOTON_SECUNDARIO}>
          Cómo funciona
        </Link>
      </div>
    </main>
  );
}
