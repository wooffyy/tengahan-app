"use client";

import { useState, useRef } from "react";
import { Friend, Place } from "../types/index";
import { searchAddress, LocResult } from "../utils/geocoding";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { Share2, Plus, MapPin, Check, UserCheck } from "lucide-react";
import { POIToggle } from "./POIToggle";
import { POICard } from "./POICard";
import { getCategoryDisplay } from "../utils/poiCategories";

interface SidebarProps {
  hasJoined: boolean;
  isAdmin: boolean;
  currentMemberId: string | null;
  isSubmittingMember: boolean;
  onRegisterMember: (
    name: string,
    lat: number,
    lng: number,
    claimAsSelf: boolean
  ) => Promise<boolean>;
  onSearch: () => void;
  isLoading: boolean;
  friends: Friend[];
  category: string[];
  setCategory: (val: string[]) => void;
  anyInput: string;
  setAnyInput: (val: string) => void;
  places: Place[];
  regionName: string;
  hasSearched: boolean;
  center: [number, number];
}

export default function Sidebar({
  hasJoined,
  isAdmin,
  currentMemberId,
  isSubmittingMember,
  onRegisterMember,
  onSearch,
  isLoading,
  friends,
  category,
  setCategory,
  anyInput,
  setAnyInput,
  places,
  regionName,
  hasSearched,
  center,
}: SidebarProps) {
  const [inputName, setInputName] = useState("");
  const [addressInput, setAddressInput] = useState("");
  const [searchResults, setSearchResults] = useState<LocResult[]>([]);
  const [selectedLoc, setSelectedLoc] = useState<LocResult | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [isSearchingLoc, setIsSearchingLoc] = useState(false);
  const [copied, setCopied] = useState(false);

  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const requestIdRef = useRef(0);

  const searchTerm =
    category[0] === "Any"
      ? anyInput || "tempat"
      : getCategoryDisplay(category[0]).label;
  const gmapsUrl = `https://www.google.com/maps/search/${encodeURIComponent(searchTerm)}/@${center[0]},${center[1]},14z`;

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      alert("Browser kamu tidak mendukung fitur lokasi.");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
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
    }, 350);
  };

  const handleSelectLoc = (loc: LocResult) => {
    setSelectedLoc(loc);
    setAddressInput(loc.displayName);
    setSearchResults([]);
  };

  const handleSubmitMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputName.trim()) {
      return alert(hasJoined ? "Isi nama temanmu dulu!" : "Isi namamu dulu!");
    }
    if (!selectedLoc) {
      return alert("Pilih alamat dari daftar atau klik Pakai lokasiku!");
    }

    const success = await onRegisterMember(
      inputName.trim(),
      selectedLoc.lat,
      selectedLoc.lng,
      !hasJoined
    );

    if (success) {
      setInputName("");
      setAddressInput("");
      setSelectedLoc(null);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert("Gagal menyalin link room.");
    }
  };

  return (
    <aside className="w-full md:w-96 bg-background md:bg-background text-foreground flex flex-col h-auto md:h-full relative z-10 -mt-5 rounded-t-3xl md:mt-0 md:rounded-none border-t md:border-t-0 md:border-r border-border">
      <div className="p-4 pt-5 pb-3 md:p-6 md:pb-4 shrink-0 flex items-center justify-between gap-3 border-b border-border/60">
        <div className="min-w-0">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight">
            tengahan
          </h1>
          <p className="text-[11px] md:text-xs text-muted-foreground mt-0.5">
            {hasJoined
              ? "Bagikan link agar temanmu ikut isi lokasi"
              : "Daftarkan lokasimu untuk menghitung titik tengah"}
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={handleShare}>
          {copied ? (
            <>
              <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-400" /> Tersalin
            </>
          ) : (
            <>
              <Share2 className="mr-1.5 h-3.5 w-3.5" /> Bagikan
            </>
          )}
        </Button>
      </div>

      <div className="flex-1 md:overflow-y-auto p-4 md:p-6 space-y-5 md:space-y-6 no-scrollbar">
        {(!hasJoined || isAdmin) && (
          <form onSubmit={handleSubmitMember} className="space-y-3">
          <p className="text-sm font-semibold">
            {hasJoined ? "Tambah Teman Manual" : "Gabung ke Room"}
          </p>

          <Input
            className="py-4 text-sm"
            placeholder={hasJoined ? "Nama temanmu" : "Namamu"}
            autoComplete="off"
            value={inputName}
            onChange={(e) => setInputName(e.target.value)}
            disabled={isSubmittingMember}
          />

          <div className="relative">
            <Input
              className="py-4 text-sm"
              placeholder={hasJoined ? "Alamat temanmu" : "Lokasi berangkatmu"}
              autoComplete="off"
              spellCheck={false}
              value={addressInput}
              onChange={(e) => handleAddressChange(e.target.value)}
              disabled={isSubmittingMember || isLocating}
            />

            {(isSearchingLoc || searchResults.length > 0) && (
              <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-popover border border-border rounded-md shadow-lg max-h-40 overflow-y-auto">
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
            className="w-full py-4"
            size="sm"
            onClick={handleUseLocation}
            disabled={isLocating || isSubmittingMember}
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

          <Button
            type="submit"
            className="w-full py-4"
            size="sm"
            disabled={
              isSubmittingMember || !inputName.trim() || !selectedLoc
            }
          >
            {isSubmittingMember ? (
              <span className="flex items-center gap-2">
                <Spinner /> Menyimpan...
              </span>
            ) : hasJoined ? (
              <>
                <Plus className="mr-1 h-4 w-4" /> Tambah Teman
              </>
            ) : (
              <>
                <UserCheck className="mr-1.5 h-4 w-4" /> Gabung ke Room
              </>
            )}
          </Button>
          </form>
        )}

        <div className="space-y-2">
          <h2 className="text-sm font-semibold mb-3">
            Kalian mau ke mana hari ini?
          </h2>
          <POIToggle
            category={category}
            setCategory={setCategory}
            anyInput={anyInput}
            setAnyInput={setAnyInput}
          />
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold mb-2">
            Daftar Teman ({friends.length})
          </p>
          {friends.map((f) => (
            <Card key={f.id} className="bg-card py-2.5">
              <CardContent className="px-3 py-0 flex justify-between items-center text-xs">
                <span className="font-medium">
                  {f.name}
                  {f.id === currentMemberId && (
                    <span className="text-muted-foreground ml-1.5">(Kamu)</span>
                  )}
                </span>
                {f.isAdmin && (
                  <span className="text-[10px] bg-blue-500/20 text-primary px-2 py-0.5 rounded-full border border-blue-500/30">
                    Admin
                  </span>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="space-y-2">
          {places.length > 0 && regionName && (
            <p className="text-xs text-muted-foreground">
              Rekomendasi di sekitar <span className="text-foreground font-medium">{regionName}</span>
            </p>
          )}

          {hasSearched && !isLoading && places.length === 0 && (
            <div className="rounded-lg border border-border bg-card/50 p-3.5 text-center text-xs text-muted-foreground space-y-1">
              <p className="font-medium text-foreground/90">Belum ada tempat yang ditemukan</p>
              <p>Coba pilih kategori lain atau cari langsung lewat Google Maps di bawah.</p>
            </div>
          )}

          {places.map((place) => (
            <POICard
              key={place.id}
              name={place.name}
              category={place.category}
              area={place.area || ""}
              address={place.address}
              lat={place.lat}
              lng={place.lng}
            />
          ))}

          <a
            className="text-xs text-muted-foreground underline text-center block pt-1"
            href={gmapsUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {places.length > 0 ? "Cari tempat lain di Google Maps" : "Cari langsung di Google Maps"}
          </a>
        </div>
      </div>

      <div className="sticky bottom-0 z-20 bg-background/95 backdrop-blur-sm p-4 md:static md:bg-background md:p-6 md:pt-4 shrink-0 border-t border-border">
        <Button
          size="lg"
          className="w-full font-bold"
          onClick={onSearch}
          disabled={isLoading || friends.length === 0}
        >
          {isLoading ? (
            <span className="flex items-center gap-2">
              <Spinner /> Mencari...
            </span>
          ) : (
            "Cari Tengahan"
          )}
        </Button>
      </div>
    </aside>
  );
}