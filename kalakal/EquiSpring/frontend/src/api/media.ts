// Backend stores media as root-relative paths ("/uploads/photos/x.jpg").
// In production Apache proxies /EquiSpring/uploads to the API, so the stored
// path needs the deployment prefix; in dev it points straight at port 7000.
const MEDIA_BASE = (import.meta.env.VITE_MEDIA_URL ?? '').replace(/\/+$/, '');

export const mediaUrl = (path: string | null | undefined): string | null => {
    if (!path) return null;
    if (/^(https?:)?\/\//.test(path) || path.startsWith('data:')) return path;
    return `${MEDIA_BASE}${path.startsWith('/') ? '' : '/'}${path}`;
};

export default mediaUrl;
