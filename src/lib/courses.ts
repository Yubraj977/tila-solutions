export type Course = {
  id: string;
  title: string;
  summary: string | null;
  price_cents: number | null;
  currency: string;
  published: boolean;
};

export type Lesson = {
  id: string;
  course_id: string;
  position: number;
  title: string;
  body: string | null;
  video_url: string | null;
};

export type Material = {
  id: string;
  course_id: string;
  lesson_id: string | null;
  title: string;
  file_path: string;
  size_bytes: number | null;
};

export function formatPrice(course: Pick<Course, "price_cents" | "currency">) {
  if (course.price_cents == null) return "Free";
  return new Intl.NumberFormat("en", { style: "currency", currency: course.currency, maximumFractionDigits: 0 }).format(
    course.price_cents / 100,
  );
}

export function formatSize(bytes: number | null) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Turns a YouTube or Vimeo page link into an embeddable player URL. */
export function embedUrl(url: string | null) {
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtube.com" || host === "m.youtube.com") {
      const id = u.searchParams.get("v") ?? u.pathname.split("/").pop();
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (host === "youtu.be") return `https://www.youtube-nocookie.com/embed${u.pathname}`;
    if (host === "vimeo.com") return `https://player.vimeo.com/video${u.pathname}`;
    if (host === "player.vimeo.com" || host.endsWith("youtube-nocookie.com")) return url;
    return null;
  } catch {
    return null;
  }
}
