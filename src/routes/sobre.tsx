import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownToLine, Box, Database, FileCheck2, Monitor, Radio } from "lucide-react";

export const Route = createFileRoute("/sobre")({
  head: () => ({
    meta: [
      { title: "Sobre o projeto | ProTerra" },
      {
        name: "description",
        content: "Proposta, estrutura e evidências de campo do protótipo ProTerra.",
      },
    ],
  }),
  component: AboutPage,
});

const stages = [
  { name: "Sensores", detail: "Chuva, umidade, inclinação e vibração", icon: Radio },
  { name: "Estação", detail: "Arduino Uno e XIAO ESP32-C3", icon: Box },
  { name: "Transmissão", detail: "Wi-Fi e Firebase Realtime Database", icon: Database },
  { name: "Painel", detail: "Leituras, histórico e exportação", icon: Monitor },
];

function AboutPage() {
  return (
    <div className="pro-dashboard">
      <header className="dash-intro">
        <div>
          <h1>Sobre o ProTerra</h1>
          <p>INTEGRA SENAI · SENAI Goiana · Técnico em Administração</p>
        </div>
        <Link to="/historico" className="dash-button">
          <ArrowDownToLine size={17} aria-hidden="true" /> Consultar histórico
        </Link>
      </header>
      <section className="dash-panel about-section">
        <h2>Dados de encosta para orientar vistorias</h2>
        <p>
          O ProTerra instrumenta um ponto de encosta e reúne leituras locais para apoiar a
          priorização de vistorias pela Defesa Civil do Paulista (PE).
        </p>
        <ol className="about-stages" aria-label="Percurso das leituras">
          {stages.map(({ name, detail, icon: Icon }) => (
            <li key={name}>
              <Icon size={20} aria-hidden="true" />
              <strong>{name}</strong>
              <span>{detail}</span>
            </li>
          ))}
        </ol>
      </section>
      <div className="about-grid">
        <section className="dash-panel about-section" id="ensaio-de-campo">
          <h2>
            <FileCheck2 size={20} aria-hidden="true" /> Ensaio de campo
          </h2>
          <p>
            Em 18/11/2026, a equipe fez um ensaio de molhamento no talude da Escola SENAI Paulista,
            acompanhado por um representante da Defesa Civil. A pontuação experimental passou de 6 a
            58, abaixo do limiar de bancada de 70 pontos.
          </p>
          <p className="about-source">Entrega 8 · MVP, pitch e portfólio, pp. 1–2</p>
        </section>
        <section className="dash-panel about-section">
          <h2>Estação e limites do protótipo</h2>
          <p>
            O painel está configurado para um ponto no Ibura, Recife. Calibração dos sensores,
            confirmação das unidades e critérios de uso em campo fazem parte da validação.
          </p>
          <p>
            O índice é experimental. A inspeção de campo e a emissão de alertas oficiais cabem à
            Defesa Civil.
          </p>
        </section>
      </div>
    </div>
  );
}
