import { useEffect } from 'react';
import { MapContainer, Marker, Polygon, Polyline, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import { divIcon, latLngBounds, type LatLngTuple } from 'leaflet';
import type { LatLng } from '../map/LocationMap';
import type { LngLat } from '../../types/admin';
import type { RouteSite } from '../../types/routing';

const DEFAULT_CENTER: LatLngTuple = [6.9271, 79.8612];

export interface MapStop {
  key: string;
  latitude: number;
  longitude: number;
  label: string; // shown when the mouse is over it
  number?: number; // the stop's place in the route (empty = a plain dot)
  color: string;
  faded?: boolean; // done, or not active
}

export interface MapLine {
  key: string;
  color: string;
  positions: LatLngTuple[];
}

interface Props {
  sites?: RouteSite[];
  stops: MapStop[];
  lines?: MapLine[];
  boundary?: LngLat[] | null; // the ward's shape, [longitude, latitude] pairs
  onMapClick?: (point: LatLng) => void;
  className?: string;
}

function stopIcon(stop: MapStop) {
  const size = stop.number === undefined ? 14 : 24;
  const text = stop.number === undefined ? '' : String(stop.number);
  return divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${stop.color};opacity:${
      stop.faded ? 0.45 : 1
    };border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.35);color:#fff;font:600 11px/20px system-ui;text-align:center">${text}</div>`,
  });
}

function siteIcon(site: RouteSite) {
  const depot = site.siteType === 'DEPOT';
  return divIcon({
    className: '',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `<div style="width:28px;height:28px;border-radius:8px;background:${depot ? '#0f172a' : '#92400e'};border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);color:#fff;font:700 12px/24px system-ui;text-align:center">${
      depot ? 'D' : 'U'
    }</div>`,
  });
}

// Zooms the map to everything on it whenever the set of things changes
function FitAll({ points }: Readonly<{ points: LatLngTuple[] }>) {
  const map = useMap();
  const signature = points.map((p) => p.join(',')).join(';');
  useEffect(() => {
    if (points.length > 0) {
      map.fitBounds(latLngBounds(points), { padding: [40, 40], maxZoom: 16 });
    }
    // Only when the places change, not on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, signature]);
  return null;
}

function ClickHandler({ onMapClick }: Readonly<{ onMapClick: (point: LatLng) => void }>) {
  useMapEvents({
    click(event) {
      onMapClick({ latitude: Number(event.latlng.lat.toFixed(6)), longitude: Number(event.latlng.lng.toFixed(6)) });
    },
  });
  return null;
}

// Map for route optimization: ward shape, depots (D), disposal sites (U), stops and route lines
export function RouteMap({ sites = [], stops, lines = [], boundary, onMapClick, className = 'h-[60vh] min-h-80' }: Readonly<Props>) {
  const boundaryLatLngs = (boundary ?? []).map(([lng, lat]): LatLngTuple => [lat, lng]);
  const allPoints: LatLngTuple[] = [
    ...boundaryLatLngs,
    ...sites.map((s): LatLngTuple => [s.latitude, s.longitude]),
    ...stops.map((s): LatLngTuple => [s.latitude, s.longitude]),
  ];

  return (
    <MapContainer
      center={DEFAULT_CENTER}
      zoom={13}
      className={`w-full rounded-2xl border border-slate-200 ${onMapClick ? 'cursor-crosshair' : ''} ${className}`}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {boundaryLatLngs.length >= 3 && (
        <Polygon
          positions={boundaryLatLngs}
          pathOptions={{ color: '#10b981', weight: 2, fillOpacity: 0.06, dashArray: '6 6' }}
          interactive={false}
        />
      )}
      {lines.map((line) => (
        <Polyline key={line.key} positions={line.positions} pathOptions={{ color: line.color, weight: 4, opacity: 0.75 }} />
      ))}
      {sites.map((site) => (
        <Marker key={`site-${site.id}`} position={[site.latitude, site.longitude]} icon={siteIcon(site)}>
          <Tooltip direction="top" offset={[0, -12]}>
            {site.siteType === 'DEPOT' ? 'Depot' : 'Disposal site'}: {site.name}
          </Tooltip>
        </Marker>
      ))}
      {stops.map((stop) => (
        <Marker key={stop.key} position={[stop.latitude, stop.longitude]} icon={stopIcon(stop)}>
          <Tooltip direction="top" offset={[0, -10]}>
            {stop.label}
          </Tooltip>
        </Marker>
      ))}
      <FitAll points={allPoints} />
      {onMapClick && <ClickHandler onMapClick={onMapClick} />}
    </MapContainer>
  );
}