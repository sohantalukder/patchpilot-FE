import { permanentRedirect } from "next/navigation";

/** The old contact page. The form now lives on the support page, so /contact sends visitors there for good (308). */
export default function ContactPage() {
  permanentRedirect("/support#contact-form");
}
