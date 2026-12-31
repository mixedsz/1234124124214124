/** The biggest picture YouTube has for a video. Older uploads only have the small one, see onError where it's used. */
export const videoPicture = (id: string, size: 'maxresdefault' | 'hqdefault' = 'maxresdefault') => `https://i.ytimg.com/vi/${id}/${size}.jpg`;
