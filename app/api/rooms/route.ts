import { NextRequest, NextResponse } from "next/server";
import { customAlphabet } from "nanoid";
import { supabase } from "@/lib/supabase"

const generatIdRoom = customAlphabet("abcdefghijklmnopqrstuvwxyz0123456789", 6)

export async function POST(request: NextRequest) {
    try {
        const { name, lat, lng } = await request.json()

        if (typeof name !== "string" || !name.trim() || typeof lat !== "number" || typeof lng !== "number") {
            return NextResponse.json(
                { error: "Missing name and valid coordinates" },
                { status: 400 }
            )
        } 

        const MAX_RETRY = 5

        for (let attempt = 0; attempt < MAX_RETRY; attempt++){
            const roomId = generatIdRoom()

            const { data: member, error} = await supabase.rpc(
                "create_room_with_admin", 
                {
                    p_room_id: roomId,
                    p_admin_name: name,
                    p_lat: lat,
                    p_lng: lng,
                }
            )

            if (!error && member){
                return NextResponse.json({
                    roomId,
                    memberId: member.id
                })
            }

            if (error?.code !== "23505") {
                throw error;
            }
        }

        return NextResponse.json(
            { error: "Server is busy. Failed to create room"},
            { status: 503 }
        )
    } catch (error){
        console.error("Failed to create room:", error)
        return NextResponse.json(
            { error: "Failed to create room"},
            { status: 500}
        )
    } 
}