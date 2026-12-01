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
   * Get from localStorage
   */
  static getStorage(key) {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch {
      return null;
    }
  }

  /**
   * Set to localStorage
   */
  static setStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Save the config. Sensitive values (SENSITIVE_CONFIG_KEYS) go to
   * sessionStorage instead of localStorage, so they are not written to disk
   * for good and are not visible to other tabs.
   *
   * Limits of sessionStorage: it is still scoped to the origin, so another
   * page on the same origin opened in this same tab can read it, and browsers
   * bring it back when a closed tab is reopened or a session is restored.
   *
   * localStorage also gets `config-meta`: a save id and the names (never the
   * values) of the sensitive fields the config holds. The id ties the two
   * halves together, so a tab never merges its own sensitive values into a
   * config another tab saved; the names tell a tab which values it is missing.
   *
   * Pass `{ complete: true }` when `config` is the whole config (form submit).
   * Other saves are partial updates: they never shrink the list of expected
   * sensitive fields, and a tab that does not hold the current sensitive
   * values only updates the non-sensitive part.
   */
  static saveConfig(config, { complete = false } = {}) {
    const { safe, sensitive } = Utils.splitConfig(config);
    const meta = Utils.getStorage('config-meta') || {};
    const held = Utils.readSessionConfig();
    const holdsCurrent = !meta.id || (held !== null && held.id === meta.id);
    if (complete || holdsCurrent) {
      const id = Utils.generateConfigId();
      const present = Object.keys(sensitive).filter(key => !Utils.isBlank(sensitive[key]));
      const sensitiveKeys = complete
        ? present
        : [...new Set([...(meta.sensitiveKeys || []), ...present])];
      try {
        sessionStorage.setItem('config-sensitive', JSON.stringify({ id, values: sensitive }));
      } catch {
        // sessionStorage unavailable: sensitive values stay in memory only
      }
      Utils.setStorage('config-meta', { id, sensitiveKeys });
    }
    return Utils.setStorage('config', safe);
  }

  /**
   * Load the config, merging in this tab's sensitive values when they belong
   * to the config currently in localStorage. A config written by an earlier
   * version (sensitive values in localStorage) is adopted and scrubbed.
   */
  static loadConfig() {
    const stored = Utils.getStorage('config') || {};
    if (Utils.hasSensitiveKeys(stored)) {
      // Legacy write: it is the most recent full config, so it wins over
      // anything this tab held before.
      Utils.saveConfig(stored, { complete: true });
      return stored;
    }
    const meta = Utils.getStorage('config-meta') || {};
    const held = Utils.readSessionConfig();
    const sensitive = held !== null && meta.id && held.id === meta.id ? held.values : {};
    return { ...stored, ...sensitive };
  }

  /**
   * Names of the sensitive fields the saved config holds that are missing
   * from `config` (for example in a new tab, or after another tab saved a
   * different config). Empty when nothing has to be re-entered.
   */
  static missingSensitiveKeys(config) {
    const meta = Utils.getStorage('config-meta') || {};
    return (meta.sensitiveKeys || []).filter(key => Utils.isBlank((config || {})[key]));
  }

  /**
   * Strip sensitive values from localStorage without keeping them anywhere.
   * Used when another tab that still runs an earlier version writes the full
   * config back. Returns true when something was scrubbed.
   */
  static scrubStoredConfig() {
    const stored = Utils.getStorage('config');
    if (!stored || !Utils.hasSensitiveKeys(stored)) return false;
    const { safe, sensitive } = Utils.splitConfig(stored);
    const sensitiveKeys = Object.keys(sensitive).filter(key => !Utils.isBlank(sensitive[key]));
    Utils.setStorage('config-meta', { id: Utils.generateConfigId(), sensitiveKeys });
    Utils.setStorage('config', safe);
    return true;
  }

  static splitConfig(config) {
    const safe = {};
    const sensitive = {};
    Object.entries(config || {}).forEach(([key, value]) => {
      (Utils.SENSITIVE_CONFIG_KEYS.includes(key) ? sensitive : safe)[key] = value;
    });
    return { safe, sensitive };
  }

  static hasSensitiveKeys(config) {
    return Object.keys(config || {}).some(key => Utils.SENSITIVE_CONFIG_KEYS.includes(key));
  }

  static isBlank(value) {
    return value === undefined || value === null || value === '' ||
      (Array.isArray(value) && value.length === 0);
  }

  /**
   * This tab's sensitive half, as { id, values }, or null when there is none.
   */
  static readSessionConfig() {
    try {
      const held = JSON.parse(sessionStorage.getItem('config-sensitive'));
      if (held && typeof held.id === 'string' && held.values && typeof held.values === 'object') {
        return held;
      }
    } catch {
      // unavailable or unreadable: treated as holding nothing
    }
    return null;
  }

  // Only has to differ between saves; it is not a secret.
  static generateConfigId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  /**
   * Clear this app's storage. Removes only the app's own keys, because
   * localStorage is shared with every other site on the same origin. Each
   * store is cleared on its own so a failure in one does not skip the other.
   * Returns false when anything could not be removed.
   */
  static clearStorage() {
    let ok = true;
    ['config', 'config-meta', 'provider', 'step'].forEach(key => {
      try {
        localStorage.removeItem(key);
      } catch {
        ok = false;
      }
    });
    try {
      sessionStorage.removeItem('config-sensitive');
    } catch {
      ok = false;
    }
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

// Config fields kept out of localStorage: cloud/Databricks identifiers,
// network and resource names/IDs, people's emails, and free-form tags
// (all clouds).
Utils.SENSITIVE_CONFIG_KEYS = [
  'databricks_account_id',
  'aws_account_id',
  'azure_subscription_id',
  'project_id',
  'vpc_network_project_id',
  'metastore_id',
  'workspace_admin_email',
  'databricks_admin_user',
  'azure_admin_user',
  'google_service_account_email',
  'existing_vpc_id',
  'existing_subnet_ids',
  'existing_subnet_ids[]',
  'existing_subnet_name',
  'existing_security_group_id',
  'backend_rest_aws_vpce_id',
  'backend_relay_aws_vpce_id',
  'resource_group_name',
  'managed_resource_group_name',
  'azure_existing_resource_group_name',
  'azure_vnet_resource_group_name',
  'azure_uc_storage_account_name',
  'tags'
];

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Utils;
}
