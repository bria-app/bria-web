/** «Habla con bria»: one question, by voice or written, and its answer. It changes nothing. */
import { apiClient } from "@/services/api/client";
import type { Answer, Ask, AskedQuestion } from "@/types/assistant";

export const assistantApi = {
  ask: (companyId: string, ask: Ask, previous: AskedQuestion | null) => {
    const form = new FormData();
    if ("audio" in ask) form.append("audio", ask.audio, "pregunta");
    if ("text" in ask) form.append("text", ask.text);
    if ("ready" in ask) form.append("ready", ask.ready);
    if (previous) form.append("previous", JSON.stringify(previous));
    return apiClient.post<Answer>(`/companies/${companyId}/assistant/ask`, form);
  },
  /** bria's own Spanish voice, for devices that have none. */
  voice: async (companyId: string, text: string): Promise<ArrayBuffer> =>
    (await apiClient.postForBlob(`/companies/${companyId}/assistant/voice`, { text })).blob.arrayBuffer(),
};
