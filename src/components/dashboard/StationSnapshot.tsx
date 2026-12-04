import { Link } from "@tanstack/react-router";
import { Activity, CloudRain, Cpu, Droplets, TriangleRight } from "lucide-react";

import { SENSOR_TYPES, STATION } from "@/data/regions";
import type { Sensor } from "@/types";

const CHANNEL_ICONS = {
  pluviosidade: CloudRain,
  umidade: Droplets,
  inclinacao: TriangleRight,
  vibracao: Activity,
};

const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

export function StationSnapshot({ sensors, simulated }: { sensors: Sensor[]; simulated: boolean }) {
  return (
    <section className="dash-panel station-snapshot" aria-labelledby="station-title">
      <div className="dash-panel-heading">
        <h2 id="station-title">
          <Cpu size={18} aria-hidden="true" /> Canais da estação
        </h2>
        <Link
          to="/localidades/$neighborhoodId"
          params={{ neighborhoodId: STATION.id }}
          className="dash-text-link"
        >
          Ficha da estação
        </Link>
      </div>
      <div className="station-snapshot-body">
        <div className="station-snapshot-meta">
          <strong>{STATION.name}</strong>
          <span>{simulated ? "Simulação" : "Fonte: Firebase"}</span>
        </div>
        <dl className="station-readings" aria-label="Últimas amostras por canal">
          {SENSOR_TYPES.map(({ id, label }) => {
            const sensor = sensors.find(({ type }) => type === id);
            const last = sensor?.history.at(-1);
            const Icon = CHANNEL_ICONS[id];
            return (
              <div key={id}>
                <dt>
                  <Icon size={16} aria-hidden="true" />
                  {id === "pluviosidade" && !simulated
                    ? "Sensor de chuva"
                    : id === "umidade"
                      ? "Umidade do solo"
                      : label}
                </dt>
                <dd
                  className={
                    sensor?.status === "online" && last ? "station-reading-current" : undefined
                  }
                >
                  {last ? number.format(last.value) : "—"}
                  {last && simulated && <small>{sensor?.unit}</small>}
                </dd>
              </div>
            );
          })}
        </dl>
        <p className="station-snapshot-note">Último valor registrado de cada canal</p>
      </div>
    </section>
  );
}
