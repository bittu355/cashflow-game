export const phrases = [
  'Ready to play!', 'One moment', 'Nice move!', 'Thanks!',
  'Can we discuss?', 'Would you take less?', 'What about the loan?', 'I’ll pass',
  'Good game!', 'Play again?',
] as const
export const reasons = ['Harassment', 'Personal information', 'Spam', 'Unsafe content'] as const
export const messageLimit = 5000

export type Message = {
  seq: number
  seat: number
  time: number
  turn: number
  card: string | null
  text: string
}
export type ChatPage = {
  messages: Message[]
  more: boolean
  cursor: number
  revision: number
  blocked: number[]
  silenced: number[]
  mode: 'preset' | 'invite' | 'text'
}
export type Content = { phrase: number } | { text: string }
export type ChatAction =
  | { action: 'page'; before?: number; after?: number }
  | { action: 'send'; id: string; content: Content; deal?: number }
  | { action: 'block' | 'silence'; target: number; enabled: boolean }
  | { action: 'report'; target: number; seq?: number; reason: typeof reasons[number] }
  | { action: 'rules'; accept: boolean }
export type ChatEvent = { cursor: number; revision: number; message?: Message }
