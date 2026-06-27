"use client";

import Image from "next/image";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import type { RouteMarker } from "@/lib/route-schema";
import { logger } from "@/lib/logger";

type RouteMarkerPopupProps = {
  marker: RouteMarker;
};

export function RouteMarkerPopup({ marker }: RouteMarkerPopupProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <article className="w-72 overflow-hidden bg-white text-slate-950">
      {imageFailed ? (
        <div className="grid aspect-[3/2] place-items-center bg-slate-100 p-4 text-center text-sm text-slate-600">
          Photo unavailable. Check that this image exists in public/route-images.
        </div>
      ) : (
        <Image
          src={marker.image.src}
          alt={marker.image.alt}
          width={marker.image.width}
          height={marker.image.height}
          className="aspect-[3/2] w-full object-cover"
          sizes="288px"
          unoptimized
          onError={() => {
            logger.warn("image.missing", { markerId: marker.id, src: marker.image.src });
            setImageFailed(true);
          }}
        />
      )}
      <div className="space-y-3 p-4">
        <div className="space-y-1">
          <Badge variant="secondary">Photo stop</Badge>
          <h2 className="text-base font-semibold">{marker.title}</h2>
        </div>
        <p className="text-sm leading-6 text-slate-700">{marker.description}</p>
        <p className="text-xs text-slate-500">
          {marker.lat.toFixed(4)}, {marker.lng.toFixed(4)}
        </p>
      </div>
    </article>
  );
}
