// Browser-only showcase of EMC's aggregated dashboard summary API.
import { h } from "../dom.js";

const money = value => {
  if (value == null) return "—";
  const amount = Number(value);
  return `${amount < 0 ? "-₱" : "₱"}${Math.abs(amount).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};
const rounded = value => Math.round(value * 100) / 100;

function makeResponse(scenario) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysRemaining = daysInMonth - now.getDate();
  const monthTotal = scenario === "warning" ? 26750 : scenario === "over" ? 34200 : 21450;
  const budgetAmount = scenario === "no-budget" ? null : 30000;
  const budgetStatus = budgetAmount == null
    ? "no_budget_set"
    : monthTotal > budgetAmount ? "over_budget" : monthTotal / budgetAmount * 100 > 80 ? "warning" : "on_track";
  const categories = [
    { id: 1, name: "Food & groceries", color_code: "#5eead4", amount: monthTotal * 0.39, count: 18 },
    { id: 2, name: "Transport", color_code: "#a5b4fc", amount: monthTotal * 0.24, count: 12 },
    { id: 3, name: "Bills", color_code: "#fbbf24", amount: monthTotal * 0.22, count: 7 },
    { id: 4, name: "Personal", color_code: "#f87171", amount: monthTotal * 0.15, count: 9 },
  ].map(category => ({
    ...category,
    amount: rounded(category.amount),
    percentage: rounded(category.amount / monthTotal * 100),
  }));
  const expenses = [
    { id: 104, title: "Weekly groceries", amount: rounded(monthTotal * 0.08), category: "Food & groceries", date: now.toISOString().slice(0, 10) },
    { id: 103, title: "Electricity bill", amount: rounded(monthTotal * 0.12), category: "Bills", date: new Date(now.getFullYear(), now.getMonth(), Math.max(1, now.getDate() - 1)).toISOString().slice(0, 10) },
    { id: 102, title: "Transport card top-up", amount: rounded(monthTotal * 0.035), category: "Transport", date: new Date(now.getFullYear(), now.getMonth(), Math.max(1, now.getDate() - 2)).toISOString().slice(0, 10) },
    { id: 101, title: "Household supplies", amount: rounded(monthTotal * 0.055), category: "Personal", date: new Date(now.getFullYear(), now.getMonth(), Math.max(1, now.getDate() - 3)).toISOString().slice(0, 10) },
  ];
  const previousTotal = 24750;
  const change = rounded(monthTotal - previousTotal);
  const changePercent = previousTotal > 0 ? rounded(change / previousTotal * 100) : monthTotal > 0 ? 100 : 0;
  const dailyAverage = rounded(monthTotal / now.getDate());
  const remaining = budgetAmount == null ? null : rounded(budgetAmount - monthTotal);

  return {
    success: true,
    period: {
      current_month: start.toISOString().slice(0, 7),
      month_name: start.toLocaleDateString("en", { month: "long", year: "numeric" }),
      start_date: start.toISOString().slice(0, 10),
      end_date: now.toISOString().slice(0, 10),
      days_in_month: daysInMonth,
      days_passed: now.getDate(),
    },
    spending: {
      total_this_month: monthTotal,
      total_this_week: rounded(monthTotal * 0.18),
      total_today: expenses[0].amount,
      transaction_count: 46,
      daily_average: dailyAverage,
    },
    budget: {
      amount: budgetAmount,
      spent: monthTotal,
      remaining,
      utilization_percent: budgetAmount == null ? null : rounded(monthTotal / budgetAmount * 100),
      daily_recommended: budgetAmount == null || daysRemaining <= 0 ? null : rounded(remaining / daysRemaining),
      status: budgetStatus,
    },
    top_category: {
      id: categories[0].id,
      name: categories[0].name,
      color_code: categories[0].color_code,
      amount: categories[0].amount,
      transaction_count: categories[0].count,
      percentage: categories[0].percentage,
    },
    categories,
    top_expenses: [...expenses].sort((a, b) => b.amount - a.amount).slice(0, 4),
    recent_expenses: expenses,
    comparison: {
      last_month_total: previousTotal,
      change_amount: change,
      change_percent: changePercent,
      trend: change > 0 ? "up" : change < 0 ? "down" : "stable",
    },
  };
}

export function mount(root) {
  root.classList.add("emc-dashboard-demo");
  let selectedScenario = "on-track";
  const scenarioSelect = h("select", { id: "emc-dashboard-scenario" }, [
    h("option", { value: "on-track" }, "On-track budget"),
    h("option", { value: "warning" }, "Near budget limit"),
    h("option", { value: "over" }, "Over budget"),
    h("option", { value: "no-budget" }, "No budget set"),
  ]);
  const result = h("div", { class: "grid", style: "grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr))" });
  const response = h("pre", { class: "code" });
  const statusText = {
    on_track: "On track",
    warning: "Near budget limit",
    over_budget: "Over budget",
    no_budget_set: "No budget set",
  };

  function render() {
    const data = makeResponse(selectedScenario);
    const utilization = data.budget.utilization_percent;
    const progressWidth = Math.min(100, Math.max(0, utilization || 0));
    const budgetCard = h("article", { class: "card" },
      h("div", { class: "card-top" }, h("h3", null, "Monthly budget"), h("span", { class: "tag" }, statusText[data.budget.status])),
      h("p", null, data.budget.amount == null
        ? "Set a monthly budget to track spending against a limit."
        : `${money(data.budget.spent)} spent of ${money(data.budget.amount)}`),
      data.budget.amount == null ? null : h("div", { class: "bar" }, h("i", { style: `width:${progressWidth}%` })),
      h("div", { class: "muted", style: "font:12px var(--mono)" },
        data.budget.remaining == null
          ? "Budget remaining: —"
          : `${money(data.budget.remaining)} remaining · ${utilization}% used`));

    const spendingCard = h("article", { class: "card" },
      h("div", { class: "card-top" }, h("h3", null, "Month-to-date"), h("span", { class: "tag" }, `${data.spending.transaction_count} transactions`)),
      h("p", { style: "font-size:26px;font-weight:700;color:var(--text);margin:8px 0" }, money(data.spending.total_this_month)),
      h("div", { class: "muted", style: "font:12px var(--mono)" },
        `${money(data.spending.daily_average)} average per day · ${money(data.spending.total_this_week)} this week`));

    const compareCard = h("article", { class: "card" },
      h("div", { class: "card-top" }, h("h3", null, "vs. last month"),
        h("span", { class: "tag" }, data.comparison.trend === "up" ? "Spending up" : data.comparison.trend === "down" ? "Spending down" : "No change")),
      h("p", { style: "font-size:26px;font-weight:700;color:var(--text);margin:8px 0" },
        `${data.comparison.change_percent > 0 ? "+" : ""}${data.comparison.change_percent}%`),
      h("div", { class: "muted", style: "font:12px var(--mono)" },
        `${money(data.comparison.last_month_total)} last month · ${data.comparison.change_amount > 0 ? "+" : ""}${money(data.comparison.change_amount)} change`));

    const categoryCard = h("article", { class: "card" },
      h("div", { class: "card-top" }, h("h3", null, "Top category"), h("span", { class: "tag" }, `${data.top_category.percentage}%`)),
      h("p", { style: "font-size:20px;font-weight:700;color:var(--text);margin:8px 0" }, data.top_category.name),
      h("div", { class: "muted", style: "font:12px var(--mono)" },
        `${money(data.top_category.amount)} · ${data.top_category.transaction_count} transactions`));

    const categoriesCard = h("article", { class: "card" },
      h("h3", null, "Spending by category"),
      ...data.categories.map(category => h("div", { style: "margin-top:12px" },
        h("div", { style: "display:flex;justify-content:space-between;gap:8px;font-size:13px" },
          h("span", null, category.name), h("span", { class: "muted" }, money(category.amount))),
        h("div", { class: "bar" }, h("i", { style: `width:${category.percentage}%;background:${category.color_code}` })))));

    const recentCard = h("article", { class: "card" },
      h("h3", null, "Recent expenses"),
      ...data.recent_expenses.map(expense => h("div", { style: "display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--border)" },
        h("div", null, h("div", null, expense.title), h("div", { class: "muted", style: "font-size:12px" }, `${expense.category} · ${expense.date}`)),
        h("strong", null, money(expense.amount)))));

    result.replaceChildren(spendingCard, budgetCard, compareCard, categoryCard, categoriesCard, recentCard);
    response.textContent = JSON.stringify(data, null, 2);
  }

  scenarioSelect.addEventListener("change", () => {
    selectedScenario = scenarioSelect.value;
    render();
  });

  root.append(
    h("div", { class: "panel" },
      h("div", { class: "card-top" },
        h("div", null, h("h3", null, "EMC dashboard summary"),
          h("p", { class: "muted", style: "margin:4px 0 0" }, "GET /api/dashboard/summary/")),
        h("span", { class: "tag" }, "Sample response")),
      h("p", { class: "note" }, "Local simulation using the EMC API response shape. It does not call the live backend or access personal expense data."),
      h("div", { class: "row" }, h("label", { for: scenarioSelect.id }, "Scenario"), scenarioSelect)),
    result,
    h("details", { class: "src" }, h("summary", null, "View sample API response"), response),
    h("p", { class: "note" }, "The Django endpoint aggregates the signed-in user's spending, budget status, category breakdown, top and recent expenses, and month-over-month comparison."));
  render();
}
