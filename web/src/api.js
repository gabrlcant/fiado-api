export async function request(path, body) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error(
      "Sem conexão com a API. Verifique se o servidor está em execução e tente novamente.",
    );
  }
  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!response.ok)
    throw new Error(
      data?.erro ||
        data?.message ||
        `Não foi possível concluir a operação (HTTP ${response.status}).`,
    );
  return data;
}
export const api = {
  clientes: () => request("/clientes"),
  notinhas: () => request("/notinhas"),
  cadastrar: (nome) => request("/clientes", { nome }),
  definirPin: (id, pin, confirmacaoPin) =>
    request(`/clientes/${id}/definir-pin`, { pin, confirmacaoPin }),
  desbloquear: (id) => request(`/clientes/${id}/desbloquear-pin`, {}),
  criar: (clienteId, itens) => request("/notinhas", { clienteId, itens }),
  confirmar: (id, pinDigitado) =>
    request(`/notinhas/${id}/confirmar`, { pinDigitado }),
  pagar: (id) => request(`/notinhas/${id}/pagar`, {}),
  cancelar: (id) => request(`/notinhas/${id}/cancelar`, {}),
};
