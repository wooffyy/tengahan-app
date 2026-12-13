import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ExternalLink } from "lucide-react"
import { getCategoryDisplay } from "../utils/poiCategories"

interface POICardProps {
  name: string;
  category: string;
  area: string;
  address?: string;
  lat?: number;
  lng?: number;
}

export function POICard({ name, category, area, address, lat, lng }: POICardProps) {
  const { label, icon: CategoryIcon } = getCategoryDisplay(category);
  const query =
    name && name !== "Unknown"
      ? [name, address || area].filter(Boolean).join(", ")
      : lat !== undefined && lng !== undefined
        ? `${lat},${lng}`
        : area;
  const gmapsPlaceUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

  return (
    <a
      href={gmapsPlaceUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="block group"
    >
      <Card className="flex flex-row items-center p-3.5 md:p-4 gap-3 transition-colors group-hover:bg-accent/50">
        <CategoryIcon className="h-5 w-5 md:h-6 md:w-6 shrink-0 text-muted-foreground" />
        <CardHeader className="flex-1 min-w-0 p-0">
          <CardTitle className="text-base font-semibold truncate" title={name}>
            {name}
          </CardTitle>
          <CardDescription className="text-sm truncate">
            {label} ⋅ {area}
          </CardDescription>
          {address && <CardDescription className="text-xs line-clamp-2">{address}</CardDescription>}
        </CardHeader>
        <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground/60 transition-colors group-hover:text-foreground" />
      </Card>
    </a>
  );
}