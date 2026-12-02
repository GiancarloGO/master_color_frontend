import { ref } from 'vue';

function getSessionId() {
    let id = sessionStorage.getItem('mc_chat_session');
    if (!id) {
        id = crypto.randomUUID();
        sessionStorage.setItem('mc_chat_session', id);
    }
    return id;
}

// Respaldo cuando la API no responde y no llega el enlace desde el backend.
const FALLBACK_WA_URL = 'https://wa.me/51999830565?text=' + encodeURIComponent('Hola, vengo del asistente virtual de Master Color y quisiera hablar con un asesor.');

export function useChatbot() {
    const isLoading = ref(false);

    // El historial lo mantiene el servidor por session_id.
    async function sendMessage(message) {
        isLoading.value = true;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 60000);

        const base = import.meta.env.VITE_API_URL.replace(/\/?$/, '/');
        const url = `${base}chatbot/message`;
        const payload = { session_id: getSessionId(), message };

        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            const data = await response.json();

            if (!data.success) {
                return { reply: null, error: data.reply || 'El asistente no está disponible. Escríbenos por WhatsApp.', whatsappUrl: data.whatsapp_url ?? FALLBACK_WA_URL };
            }

            return { reply: data.reply, error: null, whatsappUrl: data.whatsapp_url ?? null };
        } catch (err) {
            clearTimeout(timeoutId);            if (err.name === 'AbortError') {
                return { reply: null, error: 'La consulta tardó demasiado. Por favor intenta de nuevo o escríbenos por WhatsApp.', whatsappUrl: FALLBACK_WA_URL };
            }
            return { reply: null, error: 'Error de conexión. Por favor intenta de nuevo o escríbenos por WhatsApp.', whatsappUrl: FALLBACK_WA_URL };
        } finally {
            isLoading.value = false;
        }
    }

    return { sendMessage, isLoading };
}
