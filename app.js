  // ─── State ───────────────────────────────────────────────────────────────
  let members = [];
  let nextId  = 1;

  const AVATAR_COLORS = [
    'linear-gradient(135deg,#6c63ff,#8b5cf6)',
    'linear-gradient(135deg,#ec4899,#f43f5e)',
    'linear-gradient(135deg,#0ea5e9,#6366f1)',
    'linear-gradient(135deg,#f59e0b,#ef4444)',
    'linear-gradient(135deg,#10b981,#06b6d4)',
    'linear-gradient(135deg,#a78bfa,#f472b6)',
  ];

  // ─── Init (valores lidos de config.js) ──────────────────────────────────────
  window.addEventListener('DOMContentLoaded', () => {
    const cfg = (typeof CONFIG !== 'undefined') ? CONFIG : {};

    // Data de vencimento: usa dueDay do config, com mês/ano atuais
    const now = new Date();
    const mm  = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(cfg.dueDay ?? 10).padStart(2, '0');
    document.getElementById('due-date').value = `${now.getFullYear()}-${mm}-${day}`;

    // Taxas
    if (cfg.fineRate  != null) document.getElementById('fine-rate').value  = cfg.fineRate;
    if (cfg.dailyRate != null) document.getElementById('daily-rate').value = cfg.dailyRate;

    // Critério de rateio
    const mode = cfg.splitMode ?? 'equal';
    const radio = document.querySelector(`input[name="split-mode"][value="${mode}"]`);
    if (radio) radio.checked = true;

    // Membros
    const membros = cfg.members ?? [];
    membros.forEach(m => addMember(m.name ?? '', m.value ?? 0));
  });

  // ─── Add / remove member ──────────────────────────────────────────────────
  function addMember(name = '', value = 0) {
    const id = nextId++;
    members.push({ id, name, value });
    renderMembersList();
    renderPaymentsList();
  }

  function removeMember(id) {
    members = members.filter(m => m.id !== id);
    renderMembersList();
    renderPaymentsList();
    updatePlanTotal();
  }

  // ─── Render members ───────────────────────────────────────────────────────
  function renderMembersList() {
    const list = document.getElementById('members-list');

    if (members.length === 0) {
      list.innerHTML = '<div class="no-members">Nenhum membro adicionado ainda.</div>';
      document.getElementById('payments-card').style.display = 'none';
      updatePlanTotal();
      return;
    }

    list.innerHTML = members.map((m, i) => `
      <div class="member-row" id="member-row-${m.id}">
        <div>
          <label for="mname-${m.id}">Nome do membro</label>
          <input type="text" id="mname-${m.id}" value="${escHtml(m.name)}"
            placeholder="Ex: Ana" oninput="updateMember(${m.id},'name',this.value)" />
        </div>
        <div>
          <label for="mval-${m.id}">Valor (R$)</label>
          <input type="number" id="mval-${m.id}" value="${m.value || ''}"
            min="0" step="0.01" placeholder="0,00"
            oninput="updateMember(${m.id},'value',parseFloat(this.value)||0)" />
        </div>
        <div class="avatar-preview">
          <div class="result-avatar" style="width:34px;height:34px;font-size:.75rem;background:${AVATAR_COLORS[i % AVATAR_COLORS.length]};flex-shrink:0;">
            ${initials(m.name || '?')}
          </div>
        </div>
        <button class="remove-btn" onclick="removeMember(${m.id})" title="Remover membro" type="button" aria-label="Remover membro">Remover</button>
      </div>
    `).join('');

    document.getElementById('payments-card').style.display = members.length ? 'block' : 'none';
    updatePlanTotal();
  }

  function updateMember(id, field, val) {
    const m = members.find(x => x.id === id);
    if (!m) return;
    m[field] = val;
    updatePlanTotal();
    syncPaymentLabels();
  }

  function updatePlanTotal() {
    const total = members.reduce((s, m) => s + (m.value || 0), 0);
    document.getElementById('plan-total').textContent = fmt(total);
  }

  // ─── Render payments ──────────────────────────────────────────────────────
  function renderPaymentsList() {
    if (!members.length) return;

    const list = document.getElementById('payments-list');

    list.innerHTML = members.map((m, i) => `
      <div class="pay-row" id="pay-row-${m.id}">
        <div class="pay-avatar" style="background:${AVATAR_COLORS[i % AVATAR_COLORS.length]};">
          ${initials(m.name || '?')}
        </div>
        <div class="pay-info">
          <div class="pay-name" id="pay-name-${m.id}">${escHtml(m.name || '(sem nome)')}</div>
          <div class="pay-plan" id="pay-plan-${m.id}">Plano: ${fmt(m.value || 0)}</div>
        </div>
        <div class="pay-controls" id="pay-controls-${m.id}">
          <div class="pay-checkbox-group">
            <input type="checkbox" id="paid-cb-${m.id}"
              onchange="togglePaid(${m.id})" />
            <label for="paid-cb-${m.id}">Pagou no prazo</label>
          </div>
          <div class="pay-input-group" id="pay-day-group-${m.id}">
            <label for="pday-${m.id}">Data do pagamento</label>
            <input type="date" id="pday-${m.id}" />
          </div>
        </div>
      </div>
    `).join('');
  }

  function togglePaid(id) {
    const cb    = document.getElementById(`paid-cb-${id}`);
    const group = document.getElementById(`pay-day-group-${id}`);
    group.style.opacity = cb.checked ? '.3' : '1';
    group.style.pointerEvents = cb.checked ? 'none' : 'auto';
  }


  function syncPaymentLabels() {
    members.forEach(m => {
      const nameEl = document.getElementById(`pay-name-${m.id}`);
      const planEl = document.getElementById(`pay-plan-${m.id}`);
      const avEl   = document.getElementById(`pay-av-${m.id}`);
      if (nameEl) nameEl.textContent = m.name || '(sem nome)';
      if (planEl) planEl.textContent = `Plano: ${fmt(m.value || 0)}`;
    });
  }

  // ─── Calculate ────────────────────────────────────────────────────────────
  function calculate() {
    if (!members.length) { showToast('Adicione pelo menos um membro.'); return; }

    const dueDateVal = document.getElementById('due-date').value; // "YYYY-MM-DD"
    const fineRate   = parseFloat(document.getElementById('fine-rate').value) / 100;
    const dailyRate  = parseFloat(document.getElementById('daily-rate').value) / 100;

    if (!dueDateVal) {
      showToast('Informe a data de vencimento do plano.'); return;
    }

    const [year, month, dueDay] = dueDateVal.split('-').map(Number);
    const dueDate = new Date(year, month - 1, dueDay);

    const totalPlan = members.reduce((s, m) => s + (m.value || 0), 0);
    if (totalPlan === 0) { showToast('O valor total do plano é R$ 0,00.'); return; }

    // Build per-member data
    const data = members.map((m, i) => {
      const cb      = document.getElementById(`paid-cb-${m.id}`);
      const paid    = cb && cb.checked;
      const payDateVal = document.getElementById(`pday-${m.id}`)?.value; // "YYYY-MM-DD"
      let daysLate  = 0;

      if (!paid) {
        if (!payDateVal) {
          return { ...m, paid, daysLate: null, error: true, colorIdx: i };
        }
        // Parse date in local time (avoid UTC offset shifting the day)
        const [py, pm, pd] = payDateVal.split('-').map(Number);
        const payDate = new Date(py, pm - 1, pd);
        daysLate = Math.max(0, Math.floor((payDate - dueDate) / 86400000));
      }

      return { ...m, paid, daysLate, payDateVal: paid ? null : payDateVal, colorIdx: i };
    });

    // Validate
    const hasError = data.find(d => d.error);
    if (hasError) {
      showToast(`Informe o dia de pagamento de "${hasError.name || 'membro'}".`);
      return;
    }

    // ── Interest model ──────────────────────────────────────────────────────
    // One late person causes the ENTIRE plan to incur a fine + daily interest.
    // The burden is shared among late payers only, distributed by days late:
    //
    // Fine (one-time):
    //   total fine = fineRate × totalPlan
    //   each late member pays: (daysLate / Σ daysLate) × totalFine
    //
    // Daily interest (per-day, on total plan):
    //   For each day d (1 → maxDaysLate):
    //     interest that day = dailyRate × totalPlan
    //     shared equally among members who are STILL late on day d (daysLate >= d)
    // ────────────────────────────────────────────────────────────────────────

    const latePayers = data.filter(d => !d.paid && d.daysLate > 0);
    const maxDays    = latePayers.length ? Math.max(...latePayers.map(d => d.daysLate)) : 0;

    // Accumulator: daily interest per member (by id)
    const dailyAccum = {};
    latePayers.forEach(d => { dailyAccum[d.id] = 0; });

    const splitMode = document.querySelector('input[name="split-mode"]:checked')?.value || 'equal';

    for (let day = 1; day <= maxDays; day++) {
      const stillLate     = latePayers.filter(d => d.daysLate >= day);
      const interestToday = dailyRate * totalPlan;

      if (splitMode === 'weighted') {
        // proportional to each member's plan value among those still late
        const lateValueSum = stillLate.reduce((s, d) => s + (d.value || 0), 0);
        stillLate.forEach(d => {
          const w = lateValueSum > 0 ? (d.value || 0) / lateValueSum : 1 / stillLate.length;
          dailyAccum[d.id] += interestToday * w;
        });
      } else {
        // equal split
        const shareToday = interestToday / stillLate.length;
        stillLate.forEach(d => { dailyAccum[d.id] += shareToday; });
      }
    }

    // Fine split by proportion of days late
    const totalLateDays = latePayers.reduce((s, d) => s + d.daysLate, 0);
    const totalFine     = fineRate * totalPlan;

    let totalInterest = 0;
    const results = data.map(d => {
      if (d.paid || d.daysLate === 0) {
        return { ...d, fine: 0, dailyInterest: 0, totalInterest: 0, totalDue: d.value || 0 };
      }

      const fine         = totalLateDays > 0 ? (d.daysLate / totalLateDays) * totalFine : 0;
      const dailyInterest = dailyAccum[d.id] || 0;
      const memberInterest = fine + dailyInterest;
      totalInterest += memberInterest;

      return { ...d, fine, dailyInterest, totalInterest: memberInterest, totalDue: (d.value || 0) + memberInterest };
    });

    renderResults(results, totalPlan, totalInterest, dueDate, year, month);
  }

  function renderResults(results, totalPlan, totalInterest, dueDate, year, month) {
    const el = document.getElementById('results');
    el.style.display = 'block';
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });

    const lateCount = results.filter(r => !r.paid && r.daysLate > 0).length;
    const paidCount = results.filter(r => r.paid || r.daysLate === 0).length;

    // Summary
    document.getElementById('summary-grid').innerHTML = `
      <div class="summary-item">
        <div class="summary-value" style="color:var(--accent2)">${fmt(totalPlan)}</div>
        <div class="summary-label">Total do plano</div>
      </div>
      <div class="summary-item">
        <div class="summary-value" style="color:var(--danger)">${fmt(totalInterest)}</div>
        <div class="summary-label">Total de juros</div>
      </div>
      <div class="summary-item">
        <div class="summary-value" style="color:var(--warning)">${lateCount}</div>
        <div class="summary-label">Em atraso</div>
      </div>
      <div class="summary-item">
        <div class="summary-value" style="color:var(--success)">${paidCount}</div>
        <div class="summary-label">No prazo</div>
      </div>
    `;

    // Individual rows
    document.getElementById('results-list').innerHTML = results.map((r, i) => {
      const isLate = !r.paid && r.daysLate > 0;
      const av     = AVATAR_COLORS[r.colorIdx % AVATAR_COLORS.length];
      const fmtDate = (s) => { if (!s) return ''; const [y,mo,d] = s.split('-'); return `${d}/${mo}/${y}`; };
      const dueLabel = isLate
        ? `${r.daysLate} dia${r.daysLate !== 1 ? 's' : ''} de atraso · paga em ${fmtDate(r.payDateVal)}`
        : r.paid ? 'Pagou no prazo' : `Pagou em ${fmtDate(r.payDateVal)}`;

      return `
        <div class="result-row ${isLate ? 'late' : 'paid'} fade-in" style="animation-delay:${i * 0.06}s">
          <div class="result-avatar ${isLate ? 'late-av' : 'paid-av'}" style="background:${isLate ? 'linear-gradient(135deg,#f59e0b,#ef4444)' : 'linear-gradient(135deg,#059669,#34d399)'}">
            ${initials(r.name || '?')}
          </div>
          <div class="result-info">
            <div class="result-name">${escHtml(r.name || '(sem nome)')}</div>
            <div class="result-sub">${dueLabel}</div>
            ${isLate ? `<div class="result-sub" style="margin-top:3px;color:var(--muted);font-size:.75rem;">
              Multa: ${fmt(r.fine)} · Juros diários: ${fmt(r.dailyInterest)}
            </div>` : ''}
          </div>
          <div class="result-amounts-block">
            <span class="result-badge ${isLate ? 'badge-late' : 'badge-paid'}">
              ${isLate ? 'Atrasado' : 'Em dia'}
            </span>
            <div class="result-amounts">
              <div class="result-plan">Plano: ${fmt(r.value || 0)}</div>
              ${isLate
                ? `<div class="result-interest">+ ${fmt(r.totalInterest)} juros</div>
                   <div class="result-total-due">Total a pagar: ${fmt(r.totalDue)}</div>`
                : `<div class="result-interest zero">Sem acréscimos</div>`
              }
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────
  function fmt(val) {
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function initials(name) {
    return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('') || '?';
  }

  function escHtml(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 3200);
  }


