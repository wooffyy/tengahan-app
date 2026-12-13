"use client"
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Friend, Place } from "../../types/index";
import { calculateCentroid } from "../../utils/centroid";
import { getNearbyPlaces } from "../../utils/places";
import { getRegionName } from "../../utils/reverseGeocode";
import Sidebar from "../../components/Sidebar";
import { supabase } from "@/lib/supabase";

const Map = dynamic(() => import("../../components/Map"), { 
    ssr: false,
    loading: () => (
      <div className="w-full h-full rounded-lg overflow-hidden border border-gray-300">
        <div className="w-full h-full bg-gray-200 animate-pulse"></div>
      </div>
    )
  }
);

interface RoomClientProps {
    roomId: string;
    initialFriends: Friend[]
    initialCategory: string
    initialAnyInput: string
    initialPlaces: Place[]
}

export default function RoomClient({ roomId, initialFriends, initialCategory, initialAnyInput, initialPlaces }: RoomClientProps){
  const [friends, setFriends] = useState<Friend[]>(initialFriends);
  const [currentMemberId, setCurrentMemberId] = useState<string | null>(null)
  const [inputName, setInputName] = useState<string>("");
  const [places, setPlaces] = useState<Place[]>(initialPlaces);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSubmittingMember, setIsSubmittingMember] = useState<boolean>(false);
  const [category, setCategory] = useState<string[]>([initialCategory]);
  const [anyInput, setAnyInput] = useState<string>(initialAnyInput);
  const [hasSearched, setHasSearched] = useState<boolean>(initialPlaces.length > 0);
  const [regionName, setRegionName] = useState<string>("");
  
  const currentMember = currentMemberId
    ? friends.find((f) => f.id === currentMemberId)
    : undefined;
  const hasJoined = Boolean(currentMember);
  const isAdmin = Boolean(currentMember?.isAdmin);

  const rawCenter = calculateCentroid(friends);
  const center: [number, number] = rawCenter || [0, 0];
  const mapCentroid = rawCenter ? { lat: rawCenter[0], lng: rawCenter[1] } : null;
  console.log(center);

  useEffect(() => {
    const saveId = localStorage.getItem(`tengahan_member_${roomId}`)
    if (saveId) { setCurrentMemberId(saveId) }
  }, [roomId])

  useEffect(() => {
    if (places.length === 0 || !rawCenter) return;
    let cancelled = false;

    getRegionName(rawCenter[0], rawCenter[1]).then((areaName) => {
      if (!cancelled) setRegionName(areaName);
    });

    return () => {
      cancelled = true;
    };
  }, [places.length, rawCenter?.[0], rawCenter?.[1]]);

  useEffect(() => {
    const channel = supabase
      .channel(`room-${roomId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "room_members",
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          const row = payload.new as {
            id: string; name: string; lat: number; lng: number; is_admin: boolean;
          };

          setFriends((prev) => {
            if (prev.some((f) => f.id === row.id)) return prev;
            return [
              ...prev,
              { id: row.id, name: row.name, lat: row.lat, lng: row.lng, isAdmin: row.is_admin },
            ];
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "rooms",
          filter: `id=eq.${roomId}`,
        },
        (payload) => {
          const updated = payload.new as {
            category?: string;
            any_input?: string;
            places?: Place[];
          };
          if (updated.category) setCategory([updated.category]);
          if (typeof updated.any_input === "string") {
            setAnyInput(updated.any_input);
          }
          if (Array.isArray(updated.places)) {
            setPlaces(updated.places);
            setHasSearched(true)
          }
        }
      )
      .subscribe();
      
    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId]);

  const handleRegisterMember = async (name: string, lat: number, lng: number, claimAsSelf: boolean): Promise<boolean> => {
    setIsSubmittingMember(true)
    try {
      const response = await fetch(`/api/rooms/${roomId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json"},
        body: JSON.stringify({ name, lat, lng }),
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Gagal menyimpan lokasi")
      }

      const rawMember = data.member ?? data;
      if (!rawMember?.id) {
        throw new Error("Respons server tidak menyertakan ID peserta");
      }

      const newMember: Friend = {
        id: rawMember.id,
        name: rawMember.name,
        lat: rawMember.lat,
        lng: rawMember.lng,
        isAdmin: Boolean(rawMember.isAdmin ?? rawMember.is_admin),
      };

      if (claimAsSelf) {
        localStorage.setItem(`tengahan_member_${roomId}`, newMember.id)
        setCurrentMemberId(newMember.id)
      }

      setFriends((prev) => {
        if (prev.some((f) => f.id === newMember.id)) return prev;
        return [...prev, newMember] 
      })

      return true

    } catch (error) {
      console.error("Register member failed:", error)
      alert(error instanceof Error ? error.message : "Terjadi kesalahan saat menyimpan lokasi")
      return false
    } finally {
      setIsSubmittingMember(false)
    }
  }

  const handleSearch = async () => {
    if (!rawCenter) return alert("Masukkan lokasi terlebih dahulu!");
    setIsLoading(true);
    try {
      const nearbyPlaces = await getNearbyPlaces(category[0], anyInput, center[0], center[1]);
      const areaName = await getRegionName(center[0], center[1]);
      setRegionName(areaName);
      setPlaces(nearbyPlaces);
      setHasSearched(true)

      await supabase
        .from("rooms")
        .update({ category: category[0], any_input: anyInput, places: nearbyPlaces })
        .eq("id", roomId)
    } catch (error) {
      console.error("getNearbyPlaces failed:", error);
      alert("Gagal mencari tempat");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div data-room-id={roomId} className="flex flex-col md:flex-row min-h-screen md:h-screen w-screen md:overflow-hidden">
      <Sidebar
        hasJoined={hasJoined}
        isAdmin={isAdmin}
        currentMemberId={currentMemberId}
        isSubmittingMember={isSubmittingMember}
        onRegisterMember={handleRegisterMember}
        onSearch={handleSearch}
        isLoading={isLoading}
        friends={friends}
        category={category}
        setCategory={setCategory}
        anyInput={anyInput}
        setAnyInput={setAnyInput}
        places={places}
        regionName={regionName}
        hasSearched={hasSearched}
        center={center}
      />
      <main className="flex-none md:flex-1 relative isolate z-0 h-[38vh] md:h-full w-full order-first md:order-0">
        <Map friends={friends} centroid={mapCentroid} pois={places.map((p) => ({ id: p.id, lat: p.lat, lng: p.lng, name: p.name }))} />
      </main>
    </div>
  );
}
