"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { MapPin, Check, HelpCircle, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { searchAddress, LocResult } from "./utils/geocoding";
import { Friend } from "./types/index";

const Map = dynamic(() => import("./components/Map"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full overflow-hidden">
      <div className="w-full h-full bg-muted animate-pulse" />
    </div>
  ),
});

export default function Home() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [addressInput, setAddressInput] = useState("");
  const [searchResults, setSearchResults] = useState<LocResult[]>([]);
  const [selectedLoc, setSelectedLoc] = useState<LocResult | null>(null);

  const [isLocating, setIsLocating] = useState(false);
  const [isSearchingLoc, setIsSearchingLoc] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const requestIdRef = useRef(0);

  const applyGpsPosition = (pos: GeolocationPosition) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const label = "Lokasi saat ini";
    setSelectedLoc({
      displayName: label,
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
    });
    setAddressInput(label);
    setSearchResults([]);
    setIsSearchingLoc(false);
  };

  useEffect(() => {
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      (pos) => applyGpsPosition(pos),
      () => {
        // Abaikan error auto-detect awal; user bisa klik Use location atau ketik manual
      }
    );
  }, []);

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      alert("Browser kamu tidak mendukung fitur lokasi.");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        applyGpsPosition(pos);
        setIsLocating(false);
      },
      (error) => {
        alert("Gagal mengambil lokasi: " + error.message);
        setIsLocating(false);
      }
    );
  };

  const handleAddressChange = (val: string) => {
    setAddressInput(val);
    setSelectedLoc(null);

    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (val.trim().length < 3) {
      setSearchResults([]);
      setIsSearchingLoc(false);
      return;
    }

    setIsSearchingLoc(true);
    debounceRef.current = setTimeout(async () => {
      const thisRequestId = ++requestIdRef.current;
      try {
        const results = await searchAddress(val);
        if (thisRequestId === requestIdRef.current) {
          setSearchResults(results);
        }
      } catch {
        if (thisRequestId === requestIdRef.current) {
          setSearchResults([]);
        }
      } finally {
        if (thisRequestId === requestIdRef.current) {
          setIsSearchingLoc(false);
        }
      }
    }, 300);
  };

  const handleSelectLoc = (loc: LocResult) => {
    setSelectedLoc(loc);
    setAddressInput(loc.displayName);
    setSearchResults([]);
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) return alert("Isi namamu dulu!");
    if (!selectedLoc) return alert("Pilih lokasi dari daftar atau klik Use location!");

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          lat: selectedLoc.lat,
          lng: selectedLoc.lng,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Gagal membuat room");
      }

      localStorage.setItem(`tengahan_member_${data.roomId}`, data.memberId);
      router.push(`/room/${data.roomId}`);
    } catch (error) {
      console.error("Create room error:", error);
      alert(error instanceof Error ? error.message : "Terjadi kesalahan saat membuat room");
      setIsSubmitting(false);
    }
  };

  const previewFriends: Friend[] = selectedLoc
    ? [
        {
          id: "host-preview",
          name: name.trim() || "Kamu",
          lat: selectedLoc.lat,
          lng: selectedLoc.lng,
          isAdmin: true,
        },
      ]
    : [];

  const mapCentroid = selectedLoc
    ? { lat: selectedLoc.lat, lng: selectedLoc.lng }
    : null;

  return (
    <div className="flex flex-col md:flex-row min-h-screen md:h-screen w-screen md:overflow-hidden">
      <aside className="w-full md:w-96 bg-background text-foreground flex flex-col h-auto md:h-full relative z-10 -mt-5 rounded-t-3xl md:mt-0 md:rounded-none border-t md:border-t-0 md:border-r border-border">
        <div className="p-4 pt-6 pb-3 md:p-6 md:pb-4 shrink-0 text-center">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight">tengahan</h1>
          <p className="text-xs md:text-xs text-muted-foreground mt-1">
            Cari titik tengah yang pas buat rencana nongkrong hari ini!
          </p>

          <div className="mt-3 flex justify-center">
            <Dialog>
              <DialogTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    className="text-muted-foreground hover:text-foreground gap-1.5"
                  />
                }
              >
                <HelpCircle className="h-3.5 w-3.5" /> Cara kerja
              </DialogTrigger>

              <DialogContent className="z-1001 sm:max-w-md p-6 sm:p-7 gap-5">
                <DialogHeader className="space-y-1.5">
                  <DialogTitle>Cara kerja tengahan</DialogTitle>
                  <DialogDescription>
                    Tentukan lokasi kumpul paling adil bareng teman dalam tiga langkah:
                  </DialogDescription>
                </DialogHeader>

                <ol className="space-y-4 text-sm text-foreground/90 pt-1">
                  <li className="flex items-start gap-3.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary font-semibold text-xs mt-0.5">
                      1
                    </span>
                    <div className="space-y-0.5">
                      <p className="font-medium">Buat room</p>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Masukkan namamu dan tentukan titik berangkat lewat GPS atau ketik alamat.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary font-semibold text-xs mt-0.5">
                      2
                    </span>
                    <div className="space-y-0.5">
                      <p className="font-medium">Bagikan link ke teman</p>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Salin tautan room agar temanmu bisa memasukkan titik lokasi mereka masing-masing.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary font-semibold text-xs mt-0.5">
                      3
                    </span>
                    <div className="space-y-0.5">
                      <p className="font-medium">Lihat tempat di titik tengah</p>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Sistem menghitung koordinat tengah dan merekomendasikan kafe, mall, atau tempat kumpul terdekat.
                      </p>
                    </div>
                  </li>
                </ol>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <form onSubmit={handleCreateRoom} className="px-6 pt-2 space-y-3">
          <Input
            className="py-3 md:py-5 text-sm md:text-base"
            placeholder="Nama"
            autoComplete="off"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={isSubmitting}
          />

          <div className="relative">
            <Input
              className="py-3 md:py-5 text-sm md:text-base"
              placeholder="Lokasi"
              autoComplete="off"
              spellCheck={false}
              value={addressInput}
              onChange={(e) => handleAddressChange(e.target.value)}
              disabled={isSubmitting || isLocating}
            />

            {(isSearchingLoc || searchResults.length > 0) && (
              <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-popover border border-border rounded-md shadow-lg max-h-44 overflow-y-auto">
                {isSearchingLoc ? (
                  <div className="p-2.5 text-xs text-muted-foreground flex items-center gap-2">
                    <Spinner /> Mencari...
                  </div>
                ) : (
                  searchResults.map((loc, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectLoc(loc)}
                      className="w-full text-left p-2.5 text-xs hover:bg-accent border-b border-border last:border-0 truncate block"
                    >
                      {loc.displayName}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <Button
            type="button"
            variant="secondary"
            className="w-full py-5"
            onClick={handleUseLocation}
            disabled={isLocating || isSubmitting}
          >
            {isLocating ? (
              <span className="flex items-center gap-2">
                <Spinner /> Mengambil lokasi...
              </span>
            ) : selectedLoc ? (
              <span className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-400" /> Lokasi terpilih
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4" /> Pakai lokasiku
              </span>
            )}
          </Button>

          <div className="pt-4">
            <Button
              type="submit"
              size="lg"
              className="w-full py-5 font-semibold"
              disabled={isSubmitting || !name.trim() || !selectedLoc}
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <Spinner /> Membuat room...
                </span>
              ) : (
                "Buat room"
              )}
            </Button>

            {!isSubmitting && (!name.trim() || !selectedLoc) && (
              <p className="text-xs text-foreground/70 mt-2 flex items-center justify-center gap-1.5">
                <Info className="h-3.5 w-3.5" />
                Isi nama dan pilih lokasi dulu
              </p>
            )}
          </div>
        </form>
      </aside>

      <main className="flex-none md:flex-1 relative isolate z-0 h-[35vh] md:h-full w-full order-first md:order-0">
        <Map friends={previewFriends} centroid={mapCentroid} pois={[]} />
      </main>
    </div>
  );
}