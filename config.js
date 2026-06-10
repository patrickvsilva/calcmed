/**
 * CalcuMed – Configuração do Plano de Saúde Familiar
 * ─────────────────────────────────────────────────
 * Edite este arquivo para definir os dados iniciais da calculadora.
 * Não é necessário mexer no index.html.
 */

const CONFIG = {

  // ── Data de vencimento padrão (formato YYYY-MM-DD) ──────────────────────────
  // Será pré-preenchida no campo de vencimento ao abrir a página.
  // Altere o dia conforme o vencimento do seu plano.
  // O mês/ano serão automaticamente ajustados para o mês atual ao carregar.
  dueDay: 10,   // dia do vencimento (1–31)

  // ── Taxas ───────────────────────────────────────────────────────────────────
  fineRate: 2.0,    // multa por atraso em % (ex: 2 = 2%)
  dailyRate: 0.033,  // juros de mora em % ao dia (ex: 0.033 ≈ 1%/mês)

  // ── Critério de rateio dos juros diários ────────────────────────────────────
  // "equal"    → divisão igual entre os atrasados a cada dia
  // "weighted" → proporcional ao valor do plano de cada um
  splitMode: 'equal',

  // ── Membros da família ──────────────────────────────────────────────────────
  // Adicione ou remova entradas. Cada membro tem:
  //   name  → nome exibido na interface
  //   value → valor mensal do plano em reais (número, sem R$)
  members: [
    { name: 'Ana', value: 350.00 },
    { name: 'Bruno', value: 250.00 },
    { name: 'Carla', value: 250.00 },
    { name: 'Diego', value: 150.00 },
  ],

};
