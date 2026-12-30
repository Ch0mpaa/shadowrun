#!/usr/bin/env python3
"""
Shadowrun ASCII Animation Generator
Creates ocean waves animation in the style of leo-code-art
"""
import numpy as np
import time
import sys
from collections import namedtuple

# Animation settings
WIDTH = 80
HEIGHT = 24
FPS = 30
DURATION = 14  # seconds

# Wave parameters
SWELL = 0.3
FOAM = 0.15
DRIFT_SPEED = 0.02

# Character ramp for wave intensity (dark to light)
CHARS = " .:-=+*#%@"

def create_wave_field(t, width, height):
    """Generate wave field using sine waves"""
    x = np.linspace(0, 4 * np.pi, width)
    y = np.linspace(0, 2 * np.pi, height)
    X, Y = np.meshgrid(x, y)
    
    # Multiple wave layers
    wave1 = np.sin(X + t * DRIFT_SPEED) * SWELL
    wave2 = np.sin(X * 2 + Y * 0.5 + t * DRIFT_SPEED * 1.5) * SWELL * 0.5
    wave3 = np.sin(X * 0.5 + t * DRIFT_SPEED * 0.7) * SWELL * 0.3
    
    # Combine waves
    waves = wave1 + wave2 + wave3
    
    # Add foam at peaks
    foam = np.maximum(0, waves - FOAM) * 2
    
    return waves, foam

def render_frame(t):
    """Render a single frame"""
    waves, foam = create_wave_field(t, WIDTH, HEIGHT)
    
    # Normalize to 0-1 range
    waves_norm = (waves - waves.min()) / (waves.max() - waves.min() + 1e-8)
    foam_norm = np.clip(foam, 0, 1)
    
    # Combine wave and foam
    intensity = waves_norm * 0.7 + foam_norm * 0.3
    
    # Map to characters
    char_indices = (intensity * (len(CHARS) - 1)).astype(int)
    chars = np.vectorize(lambda i: CHARS[i])(char_indices)
    
    return chars

def animate():
    """Run the animation"""
    print("\033[2J\033[H", end="")  # Clear screen
    print("SHADOWRUN - Pentesting Skills for AI Agents")
    print("=" * WIDTH)
    
    start_time = time.time()
    frame_time = 1.0 / FPS
    
    try:
        while True:
            t = time.time() - start_time
            
            if t > DURATION:
                t = t % DURATION  # Loop
            
            # Render frame
            chars = render_frame(t)
            
            # Move cursor to top
            print("\033[H", end="")
            
            # Print frame
            for row in chars:
                print(''.join(row))
            
            time.sleep(frame_time)
            
    except KeyboardInterrupt:
        print("\n\nAnimation stopped.")

if __name__ == "__main__":
    animate()