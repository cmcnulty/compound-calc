import { BarController, BarElement, CategoryScale, Chart, Legend, LinearScale, Tooltip } from 'chart.js';
import { compound, type Contributor } from '../src/index.js';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Legend, Tooltip);

const form = document.querySelector<HTMLFormElement>('#inputs')!;
const $ = (id: string) => document.getElementById(id)!;
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

$('version').textContent = `v${__VERSION__}`;

interface Inputs {
    initial: number;
    amount: number;
    contributionPeriod: number;
    growth: number;
    rate: number;
    accrualPeriod: number;
    years: number;
    before: boolean;
}

function read(): Inputs {
    const data = new FormData(form);
    const num = (name: string) => Math.max(0, Number(data.get(name)) || 0);
    return {
        initial: num('initial'),
        amount: num('amount'),
        contributionPeriod: num('contributionPeriod'),
        growth: num('growth') / 100,
        rate: num('rate') / 100,
        accrualPeriod: num('accrualPeriod'),
        years: Math.min(80, Math.max(1, Math.round(num('years')))),
        before: data.get('before') === 'on',
    };
}

const round = (x: number) => Number(x.toFixed(6));

// Contributions that rise each year can't be a flat amount, so they're a function of the accrual period.
// The same expression is printed in the code sample, so the sample always reproduces the numbers shown.
function contributor({ amount, contributionPeriod: cp, accrualPeriod: ap, growth, before }: Inputs) {
    const raise = `${round(1 + growth)} ** Math.floor(i / ${ap})`;
    if (cp >= ap) {
        const perPeriod = round(amount * (cp / ap));
        return {
            fn: ((_, i) => perPeriod * (1 + growth) ** Math.floor(i / ap)) as Contributor,
            source: `(_, i) => ${perPeriod} * ${raise}`,
        };
    }
    const every = ap / cp;
    const offset = before ? 0 : 1;
    return {
        fn: ((_, i) => ((i + offset) % every === 0 ? amount : 0) * (1 + growth) ** Math.floor(i / ap)) as Contributor,
        source: `(_, i) => ((i + ${offset}) % ${every} === 0 ? ${amount} : 0) * ${raise}`,
    };
}

function calculate(inputs: Inputs) {
    const { initial, amount, years, rate, accrualPeriod, contributionPeriod, before, growth } = inputs;
    const args = `${initial}, ${'%AMOUNT%'}, ${years}, ${round(rate)}, ${accrualPeriod}, ${contributionPeriod}, ${before}`;
    if (growth === 0) {
        return {
            result: compound(initial, amount, years, rate, accrualPeriod, contributionPeriod, before),
            code: `const { total, result, principal } = compound(${args.replace('%AMOUNT%', String(amount))});`,
        };
    }
    const { fn, source } = contributor(inputs);
    return {
        result: compound(initial, fn, years, rate, accrualPeriod, contributionPeriod, before),
        code: [
            `// ${money.format(amount)} ${({ 12: 'a month', 4: 'a quarter', 1: 'a year' } as Record<number, string>)[contributionPeriod]}, raised ${round(growth * 100)}% each year`,
            `const contribution = ${source};`,
            `const { total, result, principal } = compound(${args.replace('%AMOUNT%', 'contribution')});`,
        ].join('\n'),
    };
}

let chart: Chart<'bar'> | undefined;

function render() {
    const inputs = read();
    const { result, code } = calculate(inputs);
    const ap = inputs.accrualPeriod;

    const years = Array.from({ length: inputs.years + 1 }, (_, y) => y);
    const putIn = years.map((y) => inputs.initial + result.principal.slice(1, y * ap + 1).reduce((a, b) => a + b, 0));
    const balance = years.map((y) => result.result[y * ap]);
    const contributed = putIn[putIn.length - 1];

    $('total').textContent = money.format(result.total);
    $('contributed').textContent = money.format(contributed);
    $('interest').textContent = money.format(result.total - contributed);
    $('code').textContent = `import { compound } from 'compound-calc';\n\n${code}`;
    $('table').innerHTML = years
        .slice(1)
        .map(
            (y) =>
                `<tr><td>${y}</td><td>${money.format(putIn[y] - putIn[y - 1])}</td><td>${money.format(balance[y])}</td></tr>`,
        )
        .join('');

    const data = {
        labels: years.map(String),
        datasets: [
            { label: 'Put in', data: putIn, backgroundColor: css('--series-1') },
            { label: 'Interest', data: balance.map((b, y) => b - putIn[y]), backgroundColor: css('--series-2') },
        ],
    };
    if (chart) {
        chart.data = data;
        chart.update();
        return;
    }
    chart = new Chart($('chart') as HTMLCanvasElement, {
        type: 'bar',
        data,
        options: {
            maintainAspectRatio: false,
            animation: false,
            interaction: { mode: 'index', intersect: false },
            scales: {
                x: { stacked: true, title: { display: true, text: 'Year' }, grid: { display: false } },
                y: { stacked: true, ticks: { callback: (v) => money.format(Number(v)) } },
            },
            plugins: {
                tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${money.format(c.parsed.y ?? 0)}` } },
            },
        },
    });
}

form.addEventListener('input', render);
render();
