/**
 * Shared application utility functions
 */

class Utils {
  /**
   * Show flash message
   */
  static showFlashMessage(message, type = 'info') {
    const container = document.getElementById('flash-messages');
    if (!container) return;
    
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type === 'error' ? 'danger' : type} alert-dismissible fade show`;
    
    const icons = {
      error: 'exclamation-triangle-fill',
      warning: 'exclamation-triangle',
      success: 'check-circle-fill',
      info: 'info-circle-fill'
    };
    
    alertDiv.innerHTML = `
      <i class="bi bi-${icons[type] || icons.info} me-2"></i>
      ${message}
      <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    container.appendChild(alertDiv);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
      alertDiv.remove();
    }, 5000);
  }

  /**
   * Show loading overlay
   */
  static showLoading(message = 'Loading...') {
    const overlay = document.getElementById('loading-overlay');
    const messageEl = document.getElementById('loading-message');
    if (overlay) {
      if (messageEl) messageEl.textContent = message;
      overlay.classList.remove('d-none');
    }
  }

  /**
   * Hide loading overlay
   */
  static hideLoading() {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
      overlay.classList.add('d-none');
    }
  }

  /**
   * Update progress indicator
   */
  static updateProgress(step) {
    const progressBar = document.getElementById('progress-bar');
    const progressContainer = document.getElementById('progress-indicator');
    
    if (!progressBar || !progressContainer) return;
    
    const progress = (step / 3) * 100;
    progressBar.style.width = `${progress}%`;
    progressBar.setAttribute('aria-valuenow', progress);
    
    if (step > 0) {
      progressContainer.style.display = 'block';
    }
    
    // Update step indicators
    for (let i = 1; i <= 3; i++) {
      const stepEl = document.getElementById(`step-${i}`);
      if (stepEl) {
        const icon = stepEl.querySelector('i');
        if (i <= step) {
          stepEl.classList.add('text-primary', 'fw-semibold');
          if (icon) {
            icon.className = `bi bi-${i}-circle-fill`;
          }
        } else {
          stepEl.classList.remove('text-primary', 'fw-semibold');
          if (icon) {
            icon.className = `bi bi-${i}-circle`;
          }
        }
      }
    }
  }

  /**
   * Debounce function
   */
  static debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  /**
   * Format date
   */
  static formatDate(date = new Date()) {
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  }

  /**
   * Get provider display name
   */
  static getProviderName(provider) {
    const names = {
      aws: 'Amazon Web Services',
      azure: 'Microsoft Azure',
      gcp: 'Google Cloud Platform'
    };
    return names[provider] || provider;
  }

  /**
   * Get provider icon class
   */
  static getProviderIcon(provider) {
    const icons = {
      aws: 'bi-amazon text-warning',
      azure: 'bi-microsoft text-info',
      gcp: 'bi-google text-success'
    };
    return icons[provider] || 'bi-cloud';
  }

  /**
   * Download file
   */
  static downloadFile(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * Read one of the app's saved values (config, provider, step).
   *
   * Everything the app saves lives in sessionStorage, not localStorage: it
   * holds account IDs, network identifiers and emails, and localStorage would
   * keep those on disk indefinitely and share them across tabs and with every
   * other site on the same origin. sessionStorage is per tab, so each tab has
   * its own independent configuration and a new tab starts empty.
   *
   * Limits of sessionStorage: another page on the same origin opened in this
   * same tab can read it, and browsers bring it back when a closed tab is
   * reopened or a session is restored.
   */
  static getStorage(key) {
    try {
      const item = sessionStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch {
      return null;
    }
  }

  /**
   * Save one of the app's values for this tab (see getStorage).
   */
  static setStorage(key, value) {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Move values that earlier versions saved in localStorage into this tab's
   * sessionStorage and remove them from localStorage. The saved state is
   * adopted as a whole, and only when this tab has none of its own; either
   * way nothing is left behind in localStorage. Returns true when something
   * was removed from localStorage.
   */
  static migrateLegacyStorage() {
    const legacy = Utils.takeLegacyStorage();
    const keys = Object.keys(legacy);
    if (keys.length === 0) return false;
    try {
      const tabHasState = Utils.STORAGE_KEYS.some(key => sessionStorage.getItem(key) !== null);
      if (!tabHasState) {
        keys.forEach(key => sessionStorage.setItem(key, legacy[key]));
      }
    } catch {
      // sessionStorage unavailable: the legacy values are dropped
    }
    return true;
  }

  /**
   * Remove the app's values from localStorage without keeping them. Used when
   * another tab that still runs an earlier version writes them back. Returns
   * true when something was removed.
   */
  static purgeLegacyStorage() {
    return Object.keys(Utils.takeLegacyStorage()).length > 0;
  }

  /**
   * Remove the app's keys from localStorage and return the raw values found.
   */
  static takeLegacyStorage() {
    const found = {};
    Utils.STORAGE_KEYS.forEach(key => {
      try {
        const value = localStorage.getItem(key);
        if (value !== null) {
          found[key] = value;
          localStorage.removeItem(key);
        }
      } catch {
        // localStorage unavailable: nothing to take
      }
    });
    return found;
  }

  /**
   * Clear this app's saved values. Removes only the app's own keys (other
   * sites on the same origin share the storage), including any left in
   * localStorage by earlier versions. Each key is removed on its own so one
   * failure does not skip the rest. Returns false when anything could not be
   * removed.
   */
  static clearStorage() {
    let ok = true;
    Utils.STORAGE_KEYS.forEach(key => {
      try {
        sessionStorage.removeItem(key);
      } catch {
        ok = false;
      }
      try {
        localStorage.removeItem(key);
      } catch {
        ok = false;
      }
    });
    return ok;
  }

  /**
   * Escape HTML
   */
  static escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Format number with commas
   */
  static formatNumber(num) {
    return num.toLocaleString('en-US');
  }

  /**
   * Wait for JSZip library to be available
   * @param {number} timeout - Maximum time to wait in milliseconds (default: 5000)
   * @returns {Promise<void>}
   */
  static async waitForJSZip(timeout = 5000) {
    if (typeof JSZip !== 'undefined') {
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      const startTime = Date.now();
      const checkInterval = 100; // Check every 100ms

      const checkJSZip = setInterval(() => {
        if (typeof JSZip !== 'undefined') {
          clearInterval(checkJSZip);
          resolve();
        } else if (Date.now() - startTime >= timeout) {
          clearInterval(checkJSZip);
          reject(new Error('JSZip library failed to load. Please check your internet connection and try again.'));
        }
      }, checkInterval);
    });
  }

}

// Keys the app saves (per tab, in sessionStorage).
Utils.STORAGE_KEYS = ['config', 'provider', 'step'];

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Utils;
}
