// ============================================
// 1. ANIMATED TITLE: LETTER BY LETTER REVEAL
// ============================================
const titleContainer = document.getElementById('dynamicTitle');
const titleWord = "CALCULATOR";
titleContainer.innerHTML = '';

for (let i = 0; i < titleWord.length; i++) {
    const span = document.createElement('span');
    span.classList.add('letter');
    span.textContent = titleWord[i];
    // Staggered delay for each letter (0.07s per letter)
    span.style.animationDelay = `${i * 0.07}s`;
    titleContainer.appendChild(span);
}

// ============================================
// 2. CALCULATOR LOGIC (Enhanced with eval fallback, but safe + percentage handling)
// ============================================
const inputBox = document.getElementById('inputbox');
let currentExpression = "";      // stores current mathematical expression
let justEvaluated = false;        // flag after pressing '='

// Helper: update display
function updateDisplay() {
    if (currentExpression === "") {
        inputBox.value = "0";
    } else {
        inputBox.value = currentExpression;
    }
}

// Safe evaluation with support for %, operator precedence, and error handling
function safeEvaluate(expr) {
    if (!expr.trim()) return "0";
    
    // Preprocess percentage: convert "50%" to "(50/100)"
    let processed = expr.replace(/(\d+(?:\.\d+)?)%/g, (match, num) => {
        return `(${parseFloat(num) / 100})`;
    });
    
    // Security: only allow digits, operators, parentheses, decimal points and spaces
    if (/[^0-9+\-*/().\s]/.test(processed)) {
        return "Error";
    }
    
    // Fix consecutive operators (e.g., "5+-3" becomes "5-3"? but we keep basic)
    processed = processed.replace(/[\+\-\*\/]{2,}/g, (match) => match.charAt(0));
    
    // Avoid starting with invalid operator (except minus for negative numbers)
    if (/^[\+\*\/]/.test(processed)) {
        processed = "0" + processed;
    }
    
    try {
        // Using Function constructor for safer evaluation than eval (still dynamic but limited scope)
        const result = Function('"use strict"; return (' + processed + ')')();
        if (result === undefined || isNaN(result) || !isFinite(result)) {
            return "Error";
        }
        // Round floating point issues (0.1+0.2 = 0.3)
        const rounded = Math.round(result * 1e10) / 1e10;
        let resultStr = rounded.toString();
        // Remove trailing .0 if needed
        if (resultStr.includes('.') && resultStr.endsWith('.0')) {
            resultStr = resultStr.slice(0, -2);
        }
        return resultStr;
    } catch (err) {
        return "Error";
    }
}

// Compute final result
function computeResult() {
    if (currentExpression === "") {
        inputBox.value = "0";
        return;
    }
    
    let exprToCompute = currentExpression;
    // Remove trailing operator if present
    if (/[+\-*/%]$/.test(exprToCompute)) {
        exprToCompute = exprToCompute.slice(0, -1);
        if (exprToCompute === "") {
            inputBox.value = "0";
            return;
        }
    }
    
    const result = safeEvaluate(exprToCompute);
    if (result === "Error") {
        inputBox.value = "Error";
        currentExpression = "";
        justEvaluated = true;
        setTimeout(() => {
            if (inputBox.value === "Error") {
                currentExpression = "";
                updateDisplay();
                justEvaluated = false;
            }
        }, 1300);
        return;
    }
    
    inputBox.value = result;
    currentExpression = result;
    justEvaluated = true;
}

// Append number, decimal or '00'
function appendNumber(value) {
    if (justEvaluated) {
        currentExpression = "";
        justEvaluated = false;
    }
    
    // Decimal handling: avoid double decimal in current operand
    if (value === ".") {
        const lastNumberMatch = currentExpression.match(/(\d+(?:\.\d+)?)$/);
        if (lastNumberMatch && lastNumberMatch[1].includes('.')) {
            return; // Already has decimal
        }
        if (currentExpression === "" || /[+\-*/]$/.test(currentExpression)) {
            currentExpression += "0.";
            updateDisplay();
            return;
        }
        currentExpression += ".";
        updateDisplay();
        return;
    }
    
    // Double zero logic
    if (value === "00") {
        if (justEvaluated) {
            currentExpression = "";
            justEvaluated = false;
        }
        if (currentExpression === "" || /[+\-*/]$/.test(currentExpression)) {
            currentExpression += "0";
            updateDisplay();
            if (currentExpression === "0") {
                currentExpression = "00";
            } else {
                currentExpression += "0";
            }
            updateDisplay();
        } else {
            currentExpression += "00";
            updateDisplay();
        }
        return;
    }
    
    // Normal digits 0-9
    if (currentExpression === "0" && !justEvaluated && value !== ".") {
        currentExpression = value;
        updateDisplay();
        return;
    }
    currentExpression += value;
    updateDisplay();
}

// Append operators (+, -, *, /)
function appendOperator(op) {
    if (justEvaluated) {
        justEvaluated = false;
        if (currentExpression !== "" && currentExpression !== "Error") {
            currentExpression += op;
            updateDisplay();
        } else {
            currentExpression = "";
            updateDisplay();
        }
        return;
    }
    
    if (currentExpression === "") {
        // Allow negative sign at start
        if (op === "-") {
            currentExpression = "-";
            updateDisplay();
        }
        return;
    }
    
    const lastChar = currentExpression[currentExpression.length - 1];
    if (['+', '-', '*', '/'].includes(lastChar)) {
        // Replace existing operator with new one
        currentExpression = currentExpression.slice(0, -1) + op;
        updateDisplay();
        return;
    }
    currentExpression += op;
    updateDisplay();
}

// Reset everything (AC)
function allClear() {
    currentExpression = "";
    justEvaluated = false;
    updateDisplay();
}

// Delete last character (DEL)
function deleteLast() {
    if (justEvaluated) {
        allClear();
        return;
    }
    if (currentExpression.length > 0) {
        currentExpression = currentExpression.slice(0, -1);
        updateDisplay();
        if (currentExpression === "") {
            inputBox.value = "0";
        }
    } else {
        inputBox.value = "0";
    }
}

// Percentage: convert last number to percentage (divide by 100)
function applyPercentage() {
    if (justEvaluated) {
        justEvaluated = false;
        if (currentExpression !== "" && currentExpression !== "Error") {
            const num = parseFloat(currentExpression);
            if (!isNaN(num)) {
                currentExpression = (num / 100).toString();
                updateDisplay();
            }
        }
        return;
    }
    
    if (currentExpression === "") return;
    
    // Find the last number in the expression
    const numberMatch = currentExpression.match(/(\d+(?:\.\d+)?)(?![^+\-*/]*\d)/);
    if (numberMatch) {
        const lastNumStr = numberMatch[1];
        const percentValue = parseFloat(lastNumStr) / 100;
        const startIndex = currentExpression.lastIndexOf(lastNumStr);
        if (startIndex !== -1) {
            const newExpr = currentExpression.slice(0, startIndex) + percentValue.toString() + currentExpression.slice(startIndex + lastNumStr.length);
            currentExpression = newExpr;
            updateDisplay();
        }
    }
}

// ============================================
// 3. EVENT LISTENERS (Buttons & Keyboard)
// ============================================
// Button click delegation
const calculatorCore = document.querySelector('.calculator-core');
if (calculatorCore) {
    calculatorCore.addEventListener('click', (e) => {
        const btn = e.target.closest('.glass-btn');
        if (!btn) return;
        
        const value = btn.getAttribute('data-value');
        
        // Number or 00 or decimal
        if (btn.classList.contains('number') || (value && /^[0-9.]+$/.test(value)) || value === '00' || value === '.') {
            appendNumber(value);
        }
        // Operators (/, *, -, +)
        else if (btn.classList.contains('operator') && value && ['/', '*', '-', '+', '%'].includes(value)) {
            if (value === '%') {
                applyPercentage();
            } else {
                appendOperator(value);
            }
        }
        // Special buttons (AC, DEL)
        else if (btn.classList.contains('special')) {
            if (value === 'AC') allClear();
            else if (value === 'DEL') deleteLast();
            else if (value === '%') applyPercentage();
        }
        // Equal button
        else if (btn.id === 'equalBtn' || btn.classList.contains('equal-glow') || value === '=') {
            computeResult();
        }
        // Fallback for any other operator detection
        else if (value === '%') {
            applyPercentage();
        }
        else if (value === '/' || value === '*' || value === '-' || value === '+') {
            appendOperator(value);
        }
    });
}

// Keyboard support (Professional Grade)
window.addEventListener('keydown', (e) => {
    const key = e.key;
    
    // Numbers 0-9
    if (/^[0-9]$/.test(key)) {
        appendNumber(key);
        e.preventDefault();
    }
    // Decimal point
    else if (key === '.') {
        appendNumber('.');
        e.preventDefault();
    }
    // Operators
    else if (key === '+') {
        appendOperator('+');
        e.preventDefault();
    }
    else if (key === '-') {
        appendOperator('-');
        e.preventDefault();
    }
    else if (key === '*') {
        appendOperator('*');
        e.preventDefault();
    }
    else if (key === '/') {
        appendOperator('/');
        e.preventDefault();
    }
    else if (key === '%') {
        applyPercentage();
        e.preventDefault();
    }
    // Equals / Enter
    else if (key === 'Enter' || key === '=') {
        computeResult();
        e.preventDefault();
    }
    // Backspace (DEL functionality)
    else if (key === 'Backspace') {
        deleteLast();
        e.preventDefault();
    }
    // Escape or Delete for AC
    else if (key === 'Escape' || key === 'Delete') {
        allClear();
        e.preventDefault();
    }
});

// Initialize display
updateDisplay();