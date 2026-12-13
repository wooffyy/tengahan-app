"use client";
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from "react-leaflet";
import { useMemo, useEffect } from "react";
import { Friend } from "../types/index";
import L from "leaflet";

interface POI {
    id: string | number;
    lat: number;
    lng: number;
    name: string;
}

interface MapProps {
    friends: Friend[];
    centroid: { lat: number; lng: number } | null
    pois: POI[];
}

const friendIcon = L.divIcon({
    className: "custom-svg-icon",
    html: `
        <svg viewBox="0 0 24 24" width="32" height="32" xmlns="http://www.w3.org/2000/svg" fill="none">
            <path fill="#2196F3" fill-rule="evenodd" d="M11.291 21.706 12 21l-.709.706zM12 21l.708.706a1 1 0 0 1-1.417 0l-.006-.007-.017-.017-.062-.063a47.708 47.708 0 0 1-1.04-1.106 49.562 49.562 0 0 1-2.456-2.908c-.892-1.15-1.804-2.45-2.497-3.734C4.535 12.612 4 11.248 4 10c0-4.539 3.592-8 8-8 4.408 0 8 3.461 8 8 0 1.248-.535 2.612-1.213 3.87-.693 1.286-1.604 2.585-2.497 3.735a49.583 49.583 0 0 1-3.496 4.014l-.062.063-.017.017-.006.006L12 21zm0-8a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" clip-rule="evenodd"/>
        </svg>`,
    iconSize: [32, 32],
    iconAnchor: [16, 30], 
    popupAnchor: [0, -30],
});

const poiIcon = L.divIcon({
    className: "custom-svg-icon",
    html: `
        <svg viewBox="0 0 24 24" width="32" height="32" xmlns="http://www.w3.org/2000/svg" fill="none">
            <path fill="#FBC02D" fill-rule="evenodd" d="M11.291 21.706 12 21l-.709.706zM12 21l.708.706a1 1 0 0 1-1.417 0l-.006-.007-.017-.017-.062-.063a47.708 47.708 0 0 1-1.04-1.106 49.562 49.562 0 0 1-2.456-2.908c-.892-1.15-1.804-2.45-2.497-3.734C4.535 12.612 4 11.248 4 10c0-4.539 3.592-8 8-8 4.408 0 8 3.461 8 8 0 1.248-.535 2.612-1.213 3.87-.693 1.286-1.604 2.585-2.497 3.735a49.583 49.583 0 0 1-3.496 4.014l-.062.063-.017.017-.006.006L12 21zm0-8a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" clip-rule="evenodd"/>
        </svg>`,
    iconSize: [32, 32],
    iconAnchor: [16, 30],
    popupAnchor: [0, -30],
});

const centroidIcon = L.divIcon({
    className: "custom-svg-icon",
    html: `
        <svg viewBox="0 0 24 24" width="48" height="48" xmlns="http://www.w3.org/2000/svg" fill="none">
            <path fill="#D32F2F" fill-rule="evenodd" d="M11.291 21.706 12 21l-.709.706zM12 21l.708.706a1 1 0 0 1-1.417 0l-.006-.007-.017-.017-.062-.063a47.708 47.708 0 0 1-1.04-1.106 49.562 49.562 0 0 1-2.456-2.908c-.892-1.15-1.804-2.45-2.497-3.734C4.535 12.612 4 11.248 4 10c0-4.539 3.592-8 8-8 4.408 0 8 3.461 8 8 0 1.248-.535 2.612-1.213 3.87-.693 1.286-1.604 2.585-2.497 3.735a49.583 49.583 0 0 1-3.496 4.014l-.062.063-.017.017-.006.006L12 21zm0-8a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" clip-rule="evenodd"/>
        </svg>`,
    iconSize: [48, 48],
    iconAnchor: [24, 45], 
    popupAnchor: [0, -45],
});

function RecenterMap({ centroid }: { centroid: { lat: number; lng: number } | null }) {
  const map = useMap()  
  useEffect(() => {
    if (!centroid) return;
    map.whenReady(() => {
      map.flyTo([centroid.lat, centroid.lng], 15, { duration: 0.8 });
    });
  }, [centroid?.lat, centroid?.lng, map]);

  return null;
}

function MapResizeObserver() {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [map]);

  return null;
}

export default function Map({ friends, centroid, pois }: MapProps) {
    const apiKey = process.env.NEXT_PUBLIC_CARTO_API_KEY;
    const cartoUrl = apiKey
      ? `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png?key=${apiKey}`
      : "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";

    const defaultPosition: [number, number] = [-6.223958802543582, 106.70812596254999]; // set di cbd ciledug as default 

    const radiusMeter = useMemo(() => {
        if (!centroid || pois.length === 0) return 0;
        const centroidCoor = L.latLng(centroid.lat, centroid.lng);
        const maxDistance = Math.max(
            ...pois.map(poi => centroidCoor.distanceTo(L.latLng(poi.lat, poi.lng)))
        ) 
        return maxDistance * 1.1;
    }, [centroid, pois]);

    return (
        <div className="w-full h-full overflow-hidden">
            <MapContainer 
                center={centroid ? [centroid.lat, centroid.lng] : defaultPosition }
                zoom={14}
                scrollWheelZoom={true}
                className="w-full h-full">
                    <RecenterMap centroid={centroid}/>
                    <MapResizeObserver />
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                        url={cartoUrl}
                        subdomains="abcd"
                        maxZoom={20}
                    />

                    {friends.map((friend) => (
                        <Marker key={friend.id} position={[friend.lat, friend.lng]} icon={friendIcon}>
                            <Popup>{friend.name}</Popup>
                        </Marker>
                    ))}

                    {pois?.map((poi) => (
                        <Marker key={poi.id} position={[poi.lat, poi.lng]} icon={poiIcon}>
                            <Popup>{poi.name}</Popup>
                        </Marker> 
                    ))}

                    {centroid && (
                        <>
                            {friends.length > 1 && (
                                <Marker position={[centroid.lat, centroid.lng]} icon={centroidIcon} zIndexOffset={1000}>
                                    <Popup>Titik Tengah (Centroid)</Popup>
                                </Marker>
                            )}

                            {radiusMeter > 0 && (
                                <Circle
                                    center={[centroid.lat, centroid.lng]}
                                    radius={radiusMeter}
                                    pathOptions={{
                                        color: "#EF5350", 
                                        fillColor: "#EF5350", 
                                        fillOpacity: 0.15,
                                        weight: 1
                                    }}
                                />
                            )}
                        </>
                    )}
            </MapContainer>
        </div>
    );
}