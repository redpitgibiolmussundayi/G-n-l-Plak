import sys, wave, struct, math, random
for k, f in enumerate((220, 277, 330)):
    w = wave.open(f"{sys.argv[1]}/ci{k}.wav", "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(44100); b = bytearray()
    for i in range(44100 * 40):
        t = i / 44100; e = math.exp(-(t % 0.5) * 5) * (0.4 + 0.6 * abs(math.sin(t * 0.3))); v = int(11000 * e * (math.sin(2 * math.pi * f * t) + 0.4 * math.sin(4 * math.pi * f * t))); b += struct.pack("<hh", v, v)
    w.writeframes(bytes(b)); w.close()
