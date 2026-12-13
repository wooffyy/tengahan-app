import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(request: NextRequest, { params }: { params: Promise<{ roomId: string }>}) {
    try {
        const { roomId } = await params
        const { name, lat, lng } = await request.json()

        if (
            typeof name !== "string" || !name.trim() ||
            typeof lat !== "number" ||
            typeof lng !== "number"
        ) {
            return NextResponse.json(
                { error: "Nama dan koordinat lokasi wajib diisi" },
                { status: 400}
            )
        }

        const { data: member, error } = await supabase
        .from("room_members")
        .insert({
            room_id: roomId,
            name: name.trim(),
            lat,
            lng,
            is_admin: false,
        })
        .select("id, name, lat, lng, is_admin")
        .single()

        if (error || !member){ throw error }

        return NextResponse.json({ 
            id: member.id,
            name: member.name,
            lat: member.lat,
            lng: member.lng,
            isAdmin: member.is_admin
        })

    } catch (error) {
        console.error("Failed to join room:", error)
        return NextResponse.json(
            { error: "Gagal menambahkan peserta ke room" },
            { status: 500}
        )
    }
}