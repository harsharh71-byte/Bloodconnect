import { useEffect, useRef } from "react";
import L from "leaflet";
function DonorMap({ donors, selectedDonorId, onSelectDonor }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef(null);
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [39.8283, -98.5795],
      zoom: 4,
      scrollWheelZoom: false
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 16
    }).addTo(map);
    markersRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = null;
    };
  }, []);
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    if (donors.length === 0) return;
    const bounds = [];
    for (const donor of donors) {
      const isSelected = donor.id === selectedDonorId;
      const markerColor = donor.isAvailable ? "#D62828" : "#64748B";
      const icon = L.divIcon({
        className: "bloodconnect-map-pin",
        html: `<div style="display:flex;align-items:center;justify-content:center;width:${isSelected ? 36 : 30}px;height:${isSelected ? 36 : 30}px;border-radius:9999px;background:${markerColor};color:#ffffff;font-weight:700;font-size:11px;border:2px solid #ffffff;box-shadow:0 2px 6px rgba(15,23,42,0.28);">${donor.bloodGroup}</div>`,
        iconSize: [isSelected ? 36 : 30, isSelected ? 36 : 30],
        iconAnchor: [isSelected ? 18 : 15, isSelected ? 18 : 15]
      });
      const marker = L.marker([donor.latitude, donor.longitude], { icon });
      marker.bindTooltip(
        `${donor.displayName} (${donor.bloodGroup}) \u2014 ${donor.city}, ${donor.state}`,
        { direction: "top" }
      );
      marker.on("click", () => {
        if (onSelectDonor) onSelectDonor(donor);
      });
      marker.addTo(layer);
      bounds.push([donor.latitude, donor.longitude]);
    }
    if (bounds.length === 1) {
      map.setView(bounds[0], 11);
    } else if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 11 });
    }
  }, [donors, selectedDonorId, onSelectDonor]);
  return <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-[#1E293B]">
            Approximate Donor Locations (OpenStreetMap)
          </h3>
          <p className="text-xs text-slate-500">
            Pins reflect approximate neighborhood areas only. Exact home addresses are never shown.
          </p>
        </div>
        <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
          {donors.length} shown
        </span>
      </div>
      <div
    ref={containerRef}
    data-testid="donor-map"
    className="w-full h-72 sm:h-80 bg-slate-100"
  />
    </div>;
}
export {
  DonorMap as default
};
