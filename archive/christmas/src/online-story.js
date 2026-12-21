// The same-origin password screen passes data in memory, never as executable HTML.
const frame = window.frameElement
export const { notes, tributes, media } = frame.gift
delete frame.gift
