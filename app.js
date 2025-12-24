let processes=[]

const inputs = document.querySelectorAll('.input');

inputs.forEach((input, index) => {
  input.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {  // اگر کلید Enter زده شد
      e.preventDefault();     // جلوگیری از رفتار پیش‌فرض (ارسال فرم)
      const nextInput = inputs[index + 1]; // فیلد بعدی
      if (nextInput) {
        nextInput.focus();   // انتقال فوکوس به فیلد بعدی
      } else {
        // اگر آخرین فیلد بود، دکمه را فشار بده یا چیزی انجام بده
        document.querySelector('button[onclick="addProcess()"]').click();
      }
    }
  });
});
function addProcess(){
  const pid=document.querySelector("#pid").value;
  const arrival=parseInt(document.querySelector("#arrival").value);
  const burst=parseInt(document.querySelector("#burst").value);
  const priority=parseInt(document.querySelector("#priority").value);
//بررسی خالی نبودن 
  if(!pid || isNaN(arrival) || isNaN(burst) || isNaN(priority)){
    alert("لطفا تمام فیلد ها را پر کنید")
    return;
  }
  if(pid<0 || arrival<0 || burst<0 || priority<0){
    alert("عدد باید بزرگتر از صفر باشد")
    return;

  }
   processes.push({
        pid,
        arrival,
        burst,
        priority
    });

    showProcessList();
    function showProcessList() {
    const list = document.getElementById("processList");
    list.innerHTML = "<h3>لیست پروسس‌ها</h3>";

    processes.forEach(p => {
        list.innerHTML += `
            <div class="process-item">
                ${p.pid} | AT:${p.arrival} | BT:${p.burst} | P:${p.priority}
            </div>
        `;
    });
}


  //ساخت آیتم جدید 
  const processItem=document.createElement("div");
  processItem.className="process-item";
  processItem.innerHTML=`
  <span>PID :${pid}</span> |
  <span>ورود:${arrival}</span> |
    <span>اجرا:${burst}</span> |
      <span>الویت:${priority}</span>
  `;

  //اضافه کردن به لیست پروسس ها
  document.getElementById("processList").appendChild(processItem);

  document.querySelector("#pid").value="";
  document.querySelector("#arrival").value="";
  document.querySelector("#burst").value="";
  document.querySelector("#priority").value="";
}

  
function runFCFS() {
    // مرتب‌سازی بر اساس زمان ورود
    let sorted = [...processes].sort((a, b) => a.arrival - b.arrival);

    let time = 0;
    let gantt = [];

    sorted.forEach(p => {
        if (time < p.arrival) {
            time = p.arrival;
        }

        let start = time;
        let end = time + p.burst;

        gantt.push({
            pid: p.pid,
            start,
            end
        });

        time = end;
    });

    drawGanttChart(gantt);
    calculateTimes(gantt);
}
function drawGanttChart(gantt) {
    const chart = document.getElementById("ganttChart");
    chart.innerHTML = "";

    gantt.forEach(block => {
        const div = document.createElement("div");
        div.className = "gantt-block";
        div.style.width = (block.end - block.start) * 40 + "px";
        div.innerHTML = `
            <span>${block.pid}</span>
            <small>${block.start} - ${block.end}</small>
        `;
        chart.appendChild(div);
    });
}

function runSJF() {
    let time = 0;
    let completed = 0;

    const n = processes.length;

    // کپی از آرایه اصلی (که خراب نشه)
    let remaining = processes.map(p => ({ ...p }));

    let gantt = [];

    while (completed < n) {
        // پروسس‌هایی که تا این زمان رسیده‌اند
        let available = remaining.filter(
            p => p.arrival <= time && !p.done
        );

        // اگر هیچ پروسسی نرسیده
        if (available.length === 0) {
            time++;
            continue;
        }

        // انتخاب کمترین Burst Time
        available.sort((a, b) => a.burst - b.burst);

        let current = available[0];

        let start = time;
        let end = time + current.burst;

        gantt.push({
            pid: current.pid,
            start,
            end
        });

        time = end;
        current.done = true;
        completed++;
    }

    drawGanttChart(gantt);
    calculateTimes(gantt);
}

function runRR() {
    const quantumValue = document.getElementById("quantum").value;

    if (quantumValue === "") {
        alert("لطفاً Quantum را وارد کنید");
        return;
    }

    const quantum = Number(quantumValue);

    if (Number.isNaN(quantum) || quantum <= 0) {
        alert("Quantum نامعتبر است");
        return;
    }

    // کپی از پروسس‌ها
    let remaining = processes.map(p => ({
        ...p,
        remainingBurst: p.burst
    }));

    let time = 0;
    let gantt = [];
    let queue = [];

    // مرتب‌سازی اولیه بر اساس زمان ورود
    remaining.sort((a, b) => a.arrival - b.arrival);

    let index = 0;

    while (queue.length > 0 || index < remaining.length) {

        // اضافه کردن پروسس‌هایی که رسیده‌اند
        while (index < remaining.length && remaining[index].arrival <= time) {
            queue.push(remaining[index]);
            index++;
        }

        // اگر صف خالیه
        if (queue.length === 0) {
            time = remaining[index].arrival;
            continue;
        }

        let current = queue.shift();

        let start = time;
        let execTime = Math.min(quantum, current.remainingBurst);

        time += execTime;
        current.remainingBurst -= execTime;

        gantt.push({
            pid: current.pid,
            start,
            end: time
        });

        // پروسس‌های جدیدی که وسط اجرا رسیدن
        while (index < remaining.length && remaining[index].arrival <= time) {
            queue.push(remaining[index]);
            index++;
        }

        // اگر هنوز کار دارد، برگردد ته صف
        if (current.remainingBurst > 0) {
            queue.push(current);
        }
    }

    drawGanttChart(gantt);
    calculateTimes(gantt);
}


function calculateTimes(gantt) {
    let result = [];

    processes.forEach(p => {
        // آخرین زمانی که این پروسس اجرا شده
        let completion = Math.max(
            ...gantt
                .filter(g => g.pid === p.pid)
                .map(g => g.end)
        );

        let turnaround = completion - p.arrival;
        let waiting = turnaround - p.burst;

        result.push({
            pid: p.pid,
            arrival: p.arrival,
            burst: p.burst,
            completion,
            turnaround,
            waiting
        });
    });

    showResultTable(result);
}

function showResultTable(data) {
    let html = `
        <table border="1" cellpadding="8">
            <tr>
                <th>PID</th>
                <th>AT</th>
                <th>BT</th>
                <th>CT</th>
                <th>TAT</th>
                <th>WT</th>
            </tr>
    `;

    let totalWT = 0;
    let totalTAT = 0;

    data.forEach(p => {
        totalWT += p.waiting;
        totalTAT += p.turnaround;

        html += `
            <tr>
                <td>${p.pid}</td>
                <td>${p.arrival}</td>
                <td>${p.burst}</td>
                <td>${p.completion}</td>
                <td>${p.turnaround}</td>
                <td>${p.waiting}</td>
            </tr>
        `;
    });

    html += `
        <tr>
            <th colspan="5">Average WT</th>
            <th>${(totalWT / data.length).toFixed(2)}</th>
        </tr>
        <tr>
            <th colspan="5">Average TAT</th>
            <th>${(totalTAT / data.length).toFixed(2)}</th>
        </tr>
        </table>
    `;

    document.getElementById("resultTable").innerHTML = html;
}
