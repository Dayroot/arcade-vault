"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { sendContact, type ContactState } from "@/app/about/actions";

const EMPTY = { name: "", email: "", msg: "" };
const IDLE: ContactState = { status: "idle" };

export default function ContactForm() {
  // Cambiar la key remonta el formulario: estado de la acción y campos vuelven a cero.
  const [round, setRound] = useState(0);
  return <Form key={round} onReset={() => setRound(round + 1)} />;
}

function Form({ onReset }: { onReset: () => void }) {
  const [state, action, pending] = useActionState(sendContact, IDLE);
  const [values, setValues] = useState(EMPTY);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status !== "invalid") return;
    const form = ref.current!;
    form.classList.remove("shake");
    void form.offsetWidth; // reinicia la animación en envíos inválidos seguidos
    form.classList.add("shake");
  }, [state]);

  const bind = (key: keyof typeof EMPTY) => ({
    id: `contact-${key}`,
    name: key,
    value: values[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setValues({ ...values, [key]: e.target.value }),
  });

  return (
    <form ref={ref} className="contact-form" action={action} noValidate>
      {state.status !== "sent" ? (
        <>
          <div className="field">
            <label htmlFor="contact-name">NOMBRE</label>
            <input {...bind("name")} placeholder="px_kai" autoComplete="name" />
          </div>
          <div className="field">
            <label htmlFor="contact-email">CORREO ELECTRÓNICO</label>
            <input {...bind("email")} type="email" placeholder="jugador@vault.gg" autoComplete="email" />
          </div>
          <div className="field">
            <label htmlFor="contact-msg">MENSAJE</label>
            <textarea {...bind("msg")} rows={5} placeholder="Cuéntanos qué tienes en mente…"></textarea>
          </div>
          <div className="hp" aria-hidden="true">
            <input name="website" tabIndex={-1} autoComplete="off" />
          </div>
          {(state.status === "invalid" || state.status === "error") && (
            <p className="form-error" role="alert">{state.message}</p>
          )}
          <button className="btn xl press" type="submit" disabled={pending} style={{ width: "100%" }}>
            {pending ? "ENVIANDO…" : "▶  ENVIAR MENSAJE"}
          </button>
        </>
      ) : (
        <div className="terminal-success" role="status">
          <div className="term-bar">
            <span className="dot r"></span><span className="dot y"></span><span className="dot g"></span>
            <span className="term-title">VAULT-OS {"//"} TERMINAL</span>
          </div>
          <div className="term-body">
            <div className="line"><span className="prompt">vault@arcade:~$</span> ./send_message --to=team</div>
            <div className="line dim">[OK] Conectando con servidor…</div>
            <div className="line dim">[OK] Validando contenido…</div>
            <div className="line dim">[OK] Transmitiendo paquete…</div>
            <div className="line success">
              &gt; MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS, {state.name.toUpperCase()}.<span className="caret">_</span>
            </div>
            <div style={{ marginTop: 18 }}>
              <button className="btn ghost" type="button" onClick={onReset}>ENVIAR OTRO MENSAJE</button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
