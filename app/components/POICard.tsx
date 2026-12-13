import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getCategoryDisplay } from "../utils/poiCategories"

interface POICardProps {
  name: string;
  category: string;
  area: string;
  address?: string;
}

export function POICard({ name, category, area, address }: POICardProps) {
  const { label, icon: CategoryIcon } = getCategoryDisplay(category);

  return (
    <Card className="flex flex-row items-center p-3.5 md:p-4 gap-3">
      <CategoryIcon className="h-5 w-5 md:h-6 md:w-6 shrink-0 text-muted-foreground" />
      <CardHeader className="flex-1 min-w-0 p-0">
        <CardTitle className="text-base font-semibold truncate" title={name}>
          {name}
        </CardTitle>
        <CardDescription className="text-sm truncate">
          {label} ⋅ {area}
        </CardDescription>
        {address && <CardDescription className="text-xs">{address}</CardDescription>}
    
      </CardHeader>
    </Card>
  );
}