(function (global) {
  /**
   * Accessible, searchable, scrollable dropdown picker.
   * Features:
   * - Instant incremental filtering
   * - Bounded height scrollable container
   * - Full keyboard navigation (ArrowDown, ArrowUp, Enter, Escape)
   * - Custom string fallback support
   * - Dynamic options updates
   */
  class ScrollPicker {
    constructor({ container, options = [], value = '', placeholder = 'Select or search...', label = '', onChange = () => {} }) {
      this.container = typeof container === 'string' ? document.querySelector(container) : container;
      this.options = options.map(opt => typeof opt === 'string' ? { value: opt, label: opt } : opt);
      this.value = value;
      this.placeholder = placeholder;
      this.label = label;
      this.onChange = onChange;
      this.isOpen = false;
      this.activeIndex = -1;
      this.filtered = [...this.options];

      this.render();
      this.bindEvents();
    }

    setOptions(options) {
      this.options = options.map(opt => typeof opt === 'string' ? { value: opt, label: opt } : opt);
      this.filter('');
    }

    setValue(val) {
      this.value = val;
      if (this.input) this.input.value = val;
    }

    render() {
      if (!this.container) return;
      this.container.classList.add('scroll-picker');
      this.container.innerHTML = `
        ${this.label ? `<label class="picker-label">${this.escape(this.label)}</label>` : ''}
        <div class="picker-control">
          <input type="text" class="picker-input" placeholder="${this.escape(this.placeholder)}" value="${this.escape(this.value)}" autocomplete="off" spellcheck="false" />
          <button type="button" class="picker-toggle" aria-label="Toggle options" tabindex="-1">▾</button>
        </div>
        <div class="picker-dropdown" hidden role="listbox">
          <ul class="picker-list"></ul>
        </div>
      `;

      this.input = this.container.querySelector('.picker-input');
      this.toggleBtn = this.container.querySelector('.picker-toggle');
      this.dropdown = this.container.querySelector('.picker-dropdown');
      this.list = this.container.querySelector('.picker-list');
    }

    escape(str) {
      return String(str || '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
    }

    bindEvents() {
      if (!this.input || !this.toggleBtn) return;
      this.input.addEventListener('focus', () => this.open());
      this.input.addEventListener('input', (e) => {
        this.filter(e.target.value);
        this.value = e.target.value;
        this.onChange(this.value);
      });

      this.toggleBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (this.isOpen) this.close();
        else {
          this.open();
          this.input.focus();
        }
      });

      this.input.addEventListener('keydown', (e) => {
        if (!this.isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
          this.open();
          return;
        }
        if (!this.isOpen) return;

        if (e.key === 'ArrowDown') {
          e.preventDefault();
          this.activeIndex = Math.min(this.activeIndex + 1, this.filtered.length - 1);
          this.updateActiveDescendant();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          this.activeIndex = Math.max(this.activeIndex - 1, 0);
          this.updateActiveDescendant();
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (this.activeIndex >= 0 && this.activeIndex < this.filtered.length) {
            this.select(this.filtered[this.activeIndex].value);
          } else {
            this.close();
          }
        } else if (e.key === 'Escape') {
          e.preventDefault();
          this.close();
        }
      });

      document.addEventListener('click', (e) => {
        if (this.container && !this.container.contains(e.target)) {
          this.close();
        }
      });
    }

    open() {
      if (!this.dropdown) return;
      this.isOpen = true;
      this.dropdown.hidden = false;
      this.filter(this.input?.value || '');
    }

    close() {
      if (!this.dropdown) return;
      this.isOpen = false;
      this.dropdown.hidden = true;
      this.activeIndex = -1;
    }

    filter(query) {
      const q = (query || '').toLowerCase().trim();
      this.filtered = this.options.filter(opt => {
        const val = (opt.value || '').toLowerCase();
        const lab = (opt.label || '').toLowerCase();
        const desc = (opt.description || '').toLowerCase();
        return val.includes(q) || lab.includes(q) || desc.includes(q);
      });

      this.renderList();
    }

    renderList() {
      if (!this.list) return;
      if (this.filtered.length === 0) {
        this.list.innerHTML = `<li class="picker-empty">No matching options (custom value accepted)</li>`;
        return;
      }

      // Limit DOM rendering to first 100 items for high performance with 400+ materials
      const displayItems = this.filtered.slice(0, 100);
      this.list.innerHTML = displayItems.map((item, idx) => `
        <li class="picker-item ${item.value === this.value ? 'selected' : ''}" data-idx="${idx}" data-val="${this.escape(item.value)}">
          <span class="picker-item-label">${this.escape(item.label || item.value)}</span>
          ${item.description ? `<span class="picker-item-desc">${this.escape(item.description)}</span>` : ''}
        </li>
      `).join('');

      if (this.filtered.length > 100) {
        this.list.innerHTML += `<li class="picker-more">... and ${this.filtered.length - 100} more (type to filter)</li>`;
      }

      this.list.querySelectorAll('.picker-item').forEach(el => {
        el.addEventListener('click', () => {
          this.select(el.getAttribute('data-val'));
        });
      });
    }

    updateActiveDescendant() {
      if (!this.list) return;
      const items = this.list.querySelectorAll('.picker-item');
      items.forEach((el, idx) => {
        if (idx === this.activeIndex) {
          el.classList.add('active');
          el.scrollIntoView({ block: 'nearest' });
        } else {
          el.classList.remove('active');
        }
      });
    }

    select(val) {
      this.value = val;
      if (this.input) this.input.value = val;
      this.onChange(val);
      this.close();
    }
  }

  global.ScrollPicker = ScrollPicker;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ScrollPicker };
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
