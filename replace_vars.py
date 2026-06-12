import os
import re

directory = '/Users/mac/Log360/src'

replacements = [
    # === CSS Variables (old -> new) ===
    (r'var\(--bg-primary\)', 'var(--background)'),
    (r'var\(--bg-secondary\)', 'var(--secondary)'),
    (r'var\(--bg-card\)', 'var(--card)'),
    (r'var\(--bg-card-hover\)', 'var(--muted)'),
    (r'var\(--bg-input\)', 'var(--background)'),
    (r'var\(--bg-sidebar\)', 'var(--sidebar)'),
    (r'var\(--border-color-hover\)', 'var(--border-hover)'),
    (r'var\(--border-color-focus\)', 'var(--border-focus)'),
    (r'var\(--border-color\)', 'var(--border)'),
    (r'var\(--text-primary\)', 'var(--foreground)'),
    (r'var\(--text-color\)', 'var(--foreground)'),
    (r'var\(--text-secondary\)', 'var(--muted-foreground)'),
    (r'var\(--text-muted\)', 'var(--muted-foreground)'),
    (r'var\(--text-inverse\)', 'var(--primary-foreground)'),
    # accent must come AFTER accent-hover/subtle/glow
    (r'var\(--accent-hover\)', 'var(--primary)'),
    (r'var\(--accent-subtle\)', 'var(--primary-subtle)'),
    (r'var\(--accent-glow\)', 'var(--primary-glow)'),
    (r'var\(--accent\)', 'var(--primary)'),
    # danger
    (r'var\(--danger-hover\)', 'var(--destructive)'),
    (r'var\(--danger-subtle\)', 'var(--danger-subtle)'),
    (r'var\(--danger-color\)', 'var(--destructive)'),
    (r'var\(--danger\)', 'var(--destructive)'),
    # success/warning (keep semantic names, just normalize)
    (r'var\(--success-subtle\)', 'var(--success-subtle)'),
    (r'var\(--success-color\)', 'var(--success)'),
    (r'var\(--warning-subtle\)', 'var(--warning-subtle)'),
    (r'var\(--warning-color\)', 'var(--warning)'),

    # === Hardcoded Hex -> CSS variables ===
    # Dark backgrounds
    (r'(?i)#0b0b10', 'var(--background)'),
    (r'(?i)#12121a', 'var(--secondary)'),
    (r'(?i)#1a1a26', 'var(--card)'),
    (r'(?i)#1a1a2e', 'var(--card)'),
    (r'(?i)#1f1f2e', 'var(--muted)'),
    (r'(?i)#15151f', 'var(--background)'),
    (r'(?i)#0e0e15', 'var(--sidebar)'),
    (r'(?i)#0f0f14', 'var(--background)'),
    (r'(?i)#0f0f17', 'var(--background)'),
    (r'(?i)#13131c', 'var(--card)'),
    (r'(?i)#0a0a0f', 'var(--background)'),
    # Text
    (r'(?i)#e8e8ed', 'var(--foreground)'),
    (r'(?i)#8b8b9e', 'var(--muted-foreground)'),
    (r'(?i)#5a5a6e', 'var(--muted-foreground)'),
    # Accent/primary (blues)
    (r'(?i)#4f7cff', 'var(--primary)'),
    (r'(?i)#6b91ff', 'var(--primary)'),
    (r'(?i)#3b82f6', 'var(--primary)'),
    (r'(?i)#2563eb', 'var(--primary)'),
    # Success (greens)
    (r'(?i)#34d399', 'var(--success)'),
    (r'(?i)#10b981', 'var(--success)'),
    (r'(?i)#059669', 'var(--success)'),
    # Warning (yellows)
    (r'(?i)#fbbf24', 'var(--warning)'),
    (r'(?i)#f59e0b', 'var(--warning)'),
    # Danger (reds)
    (r'(?i)#f87171', 'var(--destructive)'),
    (r'(?i)#ef4444', 'var(--destructive)'),
    (r'(?i)#dc2626', 'var(--destructive)'),
    (r'(?i)#b91c1c', 'var(--destructive)'),
    (r'(?i)#7f1d1d', 'var(--destructive)'),
    # Border
    (r'(?i)rgba\(255,\s*255,\s*255,\s*0\.06\)', 'var(--border)'),
    (r'(?i)rgba\(255,\s*255,\s*255,\s*0\.12\)', 'var(--border-hover)'),
    (r'(?i)rgba\(255,\s*255,\s*255,\s*0\.1\)', 'var(--border)'),
]

def process_file(filepath):
    if filepath.endswith('index.css'):
        return  # index.css already updated manually

    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    new_content = content
    for pattern, replacement in replacements:
        new_content = re.sub(pattern, replacement, new_content)

    if new_content != content:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(new_content)
        print(f'✅ Updated: {filepath}')
    else:
        print(f'   No change: {filepath}')

for root, dirs, files in os.walk(directory):
    for file in files:
        if file.endswith(('.jsx', '.css', '.js')):
            process_file(os.path.join(root, file))

print('\nDone!')
