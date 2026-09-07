// Public-domain / freely-licensed sample videos used as stand-in playable
// content for the Cineverse catalog demo. Verified reachable (see media.ts
// history) since some previously-common sample buckets (e.g. Google's old
// gtv-videos-bucket) have since started returning 403s.
export const SAMPLE_VIDEOS = [
  "https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/360/Big_Buck_Bunny_360_10s_1MB.mp4",
  "https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/360/Big_Buck_Bunny_360_10s_2MB.mp4",
  "https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_5MB.mp4",
  "https://test-videos.co.uk/vids/jellyfish/mp4/h264/360/Jellyfish_360_10s_1MB.mp4",
  "https://test-videos.co.uk/vids/sintel/mp4/h264/360/Sintel_360_10s_1MB.mp4",
  "https://vjs.zencdn.net/v/oceans.mp4",
  "https://www.learningcontainer.com/wp-content/uploads/2020/05/sample-mp4-file.mp4",
  "https://www.w3schools.com/tags/movie.mp4",
  "https://filesamples.com/samples/video/mp4/sample_640x360.mp4",
  "https://filesamples.com/samples/video/mp4/sample_960x400_ocean_with_audio.mp4",
  "https://filesamples.com/samples/video/mp4/sample_1280x720.mp4",
  "https://filesamples.com/samples/video/mp4/sample_1920x1080.mp4",
];

export function sampleVideoFor(seed: string) {
  const index = hashString(seed) % SAMPLE_VIDEOS.length;
  return SAMPLE_VIDEOS[index];
}

export function trailerVideoFor(seed: string) {
  return sampleVideoFor(`${seed}-trailer`);
}

export function posterUrlFor(seed: string) {
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}-poster/400/600`;
}

export function backdropUrlFor(seed: string) {
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}-backdrop/1600/900`;
}

export function personPhotoUrlFor(seed: string) {
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}-person/300/300`;
}

function hashString(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export const AVATAR_COLORS = [
  "#e8b923",
  "#a6790a",
  "#0071eb",
  "#00a86b",
  "#e91e8c",
  "#00bcd4",
  "#8b5cf6",
  "#d4453c",
];
