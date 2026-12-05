-- ============================================================================
-- Permitir mensajes de audio en el chat — POS Osaka
-- Fecha: 2026-11-28
--
-- Los audios entrantes de WhatsApp se guardan con type = 'audio', pero el CHECK
-- original solo aceptaba text/file/status/image. Cada audio fallaba con el
-- error 23514 (violates check constraint "chat_messages_type_check") y no se
-- guardaba en el historial del chat.
--
-- Aplicar antes de desplegar la app que guarda audios.
-- ============================================================================

ALTER TABLE public.chat_messages DROP CONSTRAINT IF EXISTS chat_messages_type_check;
ALTER TABLE public.chat_messages
    ADD CONSTRAINT chat_messages_type_check
    CHECK (type = ANY (ARRAY['text'::text, 'file'::text, 'status'::text, 'image'::text, 'audio'::text]));
