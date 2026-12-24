import photographs from "../registries/asset_licenses/photographs.json";
import logos from "../registries/asset_licenses/logos.json";

/**
 * Asset licence registry, directive sections 10 and 11.
 *
 * Photographs and manufacturer logos may only be published once a person has
 * recorded their source, copyright, licence and attribution in
 * `registries/asset_licenses/`. These helpers read that record, so a slot whose
 * asset has not been cleared renders as an unfilled frame instead of publishing an
 * image nobody has checked the rights to.
 */

export type PhotographAsset = {
  /** Key referenced by the page, e.g. "hero-plant". */
  id: string;
  /** Path under frontend/public, e.g. "/photographs/hero-plant.jpg". */
  file: string;
  /** Plain description of what the asset shows, used as alt text. */
  alt: string;
  /**
   * Whether this is a real photograph or a synthetic image.
   *
   * V3.0 section 4: generated imagery is permitted only when it is identified as
   * illustrative and never presented as a photograph of an AGX facility or of
   * manufacturer-certified equipment. The Photograph component renders a visible
   * "Illustration" label for this kind, so the distinction reaches the reader
   * rather than living only in the registry.
   */
  kind: "photograph" | "illustration";
  width: number;
  height: number;
  source: string;
  copyright: string;
  license: string;
  attribution: string;
  /** Only "cleared" assets are published. */
  status: "cleared" | "pending" | "rejected";
};

export type ManufacturerLogo = {
  id: string;
  name: string;
  file: string;
  width: number;
  height: number;
  source: string;
  license: string;
  /** Must stay "none" unless a verified, authorized relationship exists. */
  relationship: "none" | "customer" | "partner";
  usage_authorized: boolean;
};

const PHOTOGRAPHS = (photographs.assets ?? []) as PhotographAsset[];
const LOGOS = (logos.manufacturers ?? []) as ManufacturerLogo[];

/** The cleared asset for this slot, or null when none has been supplied yet. */
export function getPhotograph(id: string): PhotographAsset | null {
  const asset = PHOTOGRAPHS.find((a) => a.id === id);
  if (!asset || asset.status !== "cleared") return null;
  // A cleared entry with no `kind` would be published unlabelled, so treat the
  // omission as an illustration: the cautious reading, not the flattering one.
  return { ...asset, kind: asset.kind === "photograph" ? "photograph" : "illustration" };
}

/** Outstanding slots, for the development summary. */
export function assetSummary(): { cleared: number; pending: number; illustrations: number } {
  return {
    cleared: PHOTOGRAPHS.filter((a) => a.status === "cleared").length,
    pending: PHOTOGRAPHS.filter((a) => a.status === "pending").length,
    illustrations: PHOTOGRAPHS.filter((a) => a.status === "cleared" && a.kind !== "photograph").length,
  };
}

/** Logos are published only when a person has confirmed the usage is authorized. */
export function getLogo(id: string): ManufacturerLogo | null {
  const logo = LOGOS.find((l) => l.id === id);
  return logo && logo.usage_authorized ? logo : null;
}

export function photographCount(): { cleared: number; total: number } {
  return {
    cleared: PHOTOGRAPHS.filter((a) => a.status === "cleared").length,
    total: PHOTOGRAPHS.length,
  };
}

export type VideoAsset = {
  id: string;
  /** Path under frontend/public, e.g. "/videos/hero.mp4". */
  mp4: string;
  /** Optional WebM alternative, served first where supported. */
  webm?: string;
  /** Poster still shown before playback and when autoplay is refused. */
  poster: string;
  /** Plain description of the footage, for assistive technology. */
  description: string;
  source: string;
  copyright: string;
  license: string;
  attribution: string;
  status: "cleared" | "pending" | "rejected";
};

const VIDEOS = ((photographs as { videos?: VideoAsset[] }).videos ?? []) as VideoAsset[];

/** The cleared hero footage, or null when none has been licensed yet. */
export function getVideo(id: string): VideoAsset | null {
  const video = VIDEOS.find((v) => v.id === id);
  return video && video.status === "cleared" ? video : null;
}
