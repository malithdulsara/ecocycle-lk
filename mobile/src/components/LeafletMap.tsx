import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { colors, radius } from '@/theme';

export interface MapMarker {
  id: string;
  latitude: number;
  longitude: number;
  label: string;
  kind: 'home' | 'truck' | 'pin';
}

interface Props {
  markers: MapMarker[];
  height?: number;
}

// OpenStreetMap with Leaflet (the same map as the web portal), shown inside a WebView.
// When the markers change, the map is updated with JavaScript instead of reloading the page.
const MAP_HTML = `<!DOCTYPE html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html,body,#map{height:100%;margin:0}.lbl{font:600 12px sans-serif}</style>
</head><body><div id="map"></div><script>
var map = L.map('map', { zoomControl: false }).setView([6.9271, 79.8612], 13);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(map);
var layer = L.layerGroup().addTo(map);
var COLORS = { home: '${colors.brand600}', truck: '${colors.sky600}', pin: '${colors.red600}' };
var fitted = false;
window.showMarkers = function (markers) {
  layer.clearLayers();
  var points = [];
  markers.forEach(function (m) {
    var radius = m.kind === 'truck' ? 11 : 9;
    L.circleMarker([m.latitude, m.longitude], { radius: radius, color: '#fff', weight: 3, fillColor: COLORS[m.kind], fillOpacity: 1 })
      .bindTooltip(m.label, { permanent: true, direction: 'top', offset: [0, -10], className: 'lbl' })
      .addTo(layer);
    points.push([m.latitude, m.longitude]);
  });
  if (!fitted && points.length > 0) {
    map.fitBounds(points, { padding: [50, 50], maxZoom: 16 });
    fitted = points.length > 1;
  }
};
</script></body></html>`;

export function LeafletMap({ markers, height = 260 }: Readonly<Props>) {
  // <object>: the library's default type parameter does not work with the newest TypeScript
  const webView = useRef<WebView<object>>(null);
  const json = useMemo(() => JSON.stringify(markers), [markers]);
  const script = `window.showMarkers && window.showMarkers(${json}); true;`;

  // New markers (e.g. a truck moved): update the map that is already open
  useEffect(() => {
    webView.current?.injectJavaScript(script);
  }, [script]);

  return (
    <View style={[styles.box, { height }]}>
      <WebView<object>
        ref={webView}
        // baseUrl: OpenStreetMap only gives map tiles to pages that say where they come from
        source={{ html: MAP_HTML, baseUrl: 'https://ecocycle.lk/' }}
        originWhitelist={['*']}
        onLoadEnd={() => webView.current?.injectJavaScript(script)}
        scrollEnabled={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.slate200 },
});
