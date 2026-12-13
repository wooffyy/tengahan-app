import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import RoomClient from "./RoomClient";
import { Friend, Place } from "../../types"

interface RoomPageProps {
    params: Promise<{ roomId: String}>
}

export default async function RoomPage({ params }: RoomPageProps) {
    const { roomId } = await params

    const { data: room, error: roomError } = await supabase
        .from("rooms")
        .select("id, category, any_input, places")
        .eq("id", roomId)
        .single();

    if (roomError || !room){
        notFound()
    }

    const { data: members } = await supabase
        .from("room_members")
        .select("id, name, lat, lng, is_admin")
        .eq("room_id", roomId)
        .order("created_at", { ascending: true });

    const initialFriends: Friend[] = (members ?? []).map((m) => ({
        id: m.id,
        name: m.name,
        lat: m.lat,
        lng: m.lng,
        isAdmin: m.is_admin
    }))

    const initialPlaces: Place[] = Array.isArray(room.places) ? room.places : []

    return <RoomClient 
        roomId={room.id} 
        initialFriends={initialFriends} 
        initialCategory={room.category || "Meal"}
        initialAnyInput={room.any_input || ""}
        initialPlaces={initialPlaces}
    />
}