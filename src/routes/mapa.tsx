import { createFileRoute, Link } from "@tanstack/react-router";
import { LocateFixed, MapPin, Radio } from "lucide-react";
import { useState } from "react";

import { MapPanel } from "@/components/map/MapPanel";
import { useMonitoring } from "@/context/MonitoringContext";
import { getMunicipality, NEIGHBORHOODS, STATION } from "@/data/regions";

export const Route = createFileRoute("/mapa")({
  head: () => ({
    meta: [
      { title: "Mapa operacional | ProTerra" },
      {
        name: "description",
        content: "Localize os pontos cadastrados e confira o estado das leituras.",
      },
    ],
  }),
  component: MapaPage,
});

function MapaPage() {
  const { filters, sensorsIn, mode } = useMonitoring();
  const [pointId, setPointId] = useState(
    filters.neighborhoodId === "all" ? STATION.id : filters.neighborhoodId,
  );
  const [focusVersion, setFocusVersion] = useState(0);
  const point = NEIGHBORHOODS.find(({ id }) => id === pointId) ?? STATION;
  const channels = sensorsIn(point.municipalityId, point.id);
  const recent = channels.filter(({ status }) => status === "online").length;
  const district = point.id === STATION.id ? "Ibura · " : "";

  return (
    <div className="pro-dashboard">
      <header className="work-heading">
        <div>
          <h1>Mapa operacional</h1>
          <p>Localize a estação e consulte os canais no entorno monitorado.</p>
        </div>
        <button
          type="button"
          className="dash-button"
          onClick={() => setFocusVersion((value) => value + 1)}
        >
          <LocateFixed size={17} aria-hidden="true" /> Centralizar no ponto
        </button>
      </header>
      <div className="work-grid work-map-grid">
        <section className="dash-panel work-map" aria-labelledby="map-title">
          <div className="dash-panel-heading">
            <h2 id="map-title">
              <MapPin size={18} aria-hidden="true" />{" "}
              {getMunicipality(point.municipalityId)?.name ?? "Localização"}
            </h2>
            <label className="work-control">
              Ponto{" "}
              <select value={point.id} onChange={(event) => setPointId(event.target.value)}>
                {NEIGHBORHOODS.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <MapPanel
            municipalityId={point.municipalityId}
            neighborhoodId={point.id}
            height="clamp(20rem, 54vh, 36rem)"
            focusVersion={focusVersion}
            stationView
          />
        </section>
        <section className="dash-panel work-context" aria-labelledby="map-point">
          <div className="dash-panel-heading">
            <h2 id="map-point">
              <Radio size={18} aria-hidden="true" /> Ponto selecionado
            </h2>
          </div>
          <div className="work-context-body" key={point.id}>
            <h3>{point.name}</h3>
            <p>
              {district}
              {getMunicipality(point.municipalityId)?.name} · Pernambuco
            </p>
            <dl className="work-definition">
              <div>
                <dt>Origem</dt>
                <dd>{mode === "simulacao" ? "Simulação" : "Firebase"}</dd>
              </div>
              <div>
                <dt>Canais recentes</dt>
                <dd>
                  {recent} de {channels.length}
                </dd>
              </div>
              <div>
                <dt>Latitude</dt>
                <dd>{point.center.lat.toFixed(4)}</dd>
              </div>
              <div>
                <dt>Longitude</dt>
                <dd>{point.center.lng.toFixed(4)}</dd>
              </div>
            </dl>
            <Link
              to="/localidades/$neighborhoodId"
              params={{ neighborhoodId: point.id }}
              className="dash-text-link"
            >
              Abrir ficha do ponto
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
