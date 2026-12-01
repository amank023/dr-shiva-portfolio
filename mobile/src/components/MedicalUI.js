import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View
} from 'react-native';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Tactile spring-physics button / interactive card wrapper
 */
export function AnimatedScaleButton({
  children,
  onPress,
  style,
  disabled = false,
  scaleTo = 0.96
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (disabled) return;
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: scaleTo,
        useNativeDriver: true,
        speed: 42,
        bounciness: 4
      }),
      Animated.timing(opacityAnim, {
        toValue: 0.9,
        duration: 90,
        useNativeDriver: true
      })
    ]).start();
  };

  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 24,
        bounciness: 8
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 140,
        useNativeDriver: true
      })
    ]).start();
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      style={[
        style,
        {
          opacity: disabled ? 0.65 : opacityAnim,
          transform: [{ scale: scaleAnim }]
        }
      ]}
    >
      {children}
    </AnimatedPressable>
  );
}

/**
 * Live Medical Telemetry Pulse Dot (Concentric Radar/Vital Ripple)
 */
export function VitalPulseDot({ color = '#10b981', size = 8 }) {
  const rippleScale = useRef(new Animated.Value(1)).current;
  const rippleOpacity = useRef(new Animated.Value(0.75)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.parallel([
        Animated.timing(rippleScale, {
          toValue: 2.4,
          duration: 1500,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true
        }),
        Animated.timing(rippleOpacity, {
          toValue: 0,
          duration: 1500,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true
        })
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [rippleScale, rippleOpacity]);

  return (
    <View style={[styles.pulseContainer, { width: size * 2.4, height: size * 2.4 }]}>
      <Animated.View
        style={[
          styles.pulseHalo,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
            transform: [{ scale: rippleScale }],
            opacity: rippleOpacity
          }
        ]}
      />
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color
        }}
      />
    </View>
  );
}

/**
 * Pure geometric Medical Cross Emblem (crisp at all DPIs)
 */
export function ClinicalCrossIcon({ size = 16, color = '#ffffff', bg = '#0284c7' }) {
  const armLength = Math.round(size * 0.62);
  const armThick = Math.max(2, Math.round(size * 0.22));
  return (
    <View
      style={[
        styles.crossBox,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.3),
          backgroundColor: bg
        }
      ]}
    >
      <View
        style={{
          position: 'absolute',
          width: armLength,
          height: armThick,
          borderRadius: 1,
          backgroundColor: color
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: armThick,
          height: armLength,
          borderRadius: 1,
          backgroundColor: color
        }}
      />
    </View>
  );
}

/**
 * Animated ECG / Heartbeat Telemetry Bar for clinical hero & login portal
 */
export function EcgMonitorBar({
  label = 'ICU & OPD TELEMETRY ACTIVE',
  accentColor = '#34d399',
  trackColor = 'rgba(255,255,255,0.12)',
  textColor = '#cbd5e1'
}) {
  const sweepAnim = useRef(new Animated.Value(0)).current;
  const heartBeat = useRef(new Animated.Value(1)).current;
  const [trackWidth, setTrackWidth] = useState(140);

  useEffect(() => {
    const sweepLoop = Animated.loop(
      Animated.timing(sweepAnim, {
        toValue: 1,
        duration: 2400,
        easing: Easing.linear,
        useNativeDriver: true
      })
    );

    const heartLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(heartBeat, {
          toValue: 1.25,
          duration: 180,
          useNativeDriver: true
        }),
        Animated.timing(heartBeat, {
          toValue: 0.95,
          duration: 160,
          useNativeDriver: true
        }),
        Animated.timing(heartBeat, {
          toValue: 1.18,
          duration: 140,
          useNativeDriver: true
        }),
        Animated.timing(heartBeat, {
          toValue: 1,
          duration: 720,
          useNativeDriver: true
        })
      ])
    );

    sweepLoop.start();
    heartLoop.start();
    return () => {
      sweepLoop.stop();
      heartLoop.stop();
    };
  }, [sweepAnim, heartBeat]);

  const translateX = sweepAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-30, Math.max(trackWidth, 80)]
  });

  return (
    <View style={styles.ecgWrap}>
      <Animated.Text
        style={[
          styles.ecgHeart,
          { color: accentColor, transform: [{ scale: heartBeat }] }
        ]}
      >
        ♥
      </Animated.Text>
      <Text style={[styles.ecgLabel, { color: textColor }]} numberOfLines={1}>
        {label}
      </Text>
      <View
        style={[styles.ecgTrack, { backgroundColor: trackColor }]}
        onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
      >
        {/* Stylized ECG spike segments */}
        <View style={styles.ecgPeaksRow}>
          <View style={[styles.ecgSpikeShort, { backgroundColor: accentColor }]} />
          <View style={[styles.ecgSpikeTall, { backgroundColor: accentColor }]} />
          <View style={[styles.ecgSpikeDip, { backgroundColor: accentColor }]} />
          <View style={[styles.ecgSpikeShort, { backgroundColor: accentColor }]} />
        </View>
        {/* Traveling scanner pulse beam */}
        <Animated.View
          style={[
            styles.ecgBeam,
            {
              backgroundColor: accentColor,
              transform: [{ translateX }]
            }
          ]}
        />
      </View>
    </View>
  );
}

/**
 * Staggered Card Entrance Animation (Opacity + Slide Up)
 */
export function FadeInSlideCard({ children, index = 0, delayStep = 55, style }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(14)).current;

  useEffect(() => {
    const delay = Math.min(index * delayStep, 350);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 320,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 340,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      })
    ]).start();
  }, [index, delayStep, opacity, translateY]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity,
          transform: [{ translateY }]
        }
      ]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Animated numeric counter for KPI metrics
 */
export function AnimatedCounter({ value, suffix = '', style }) {
  const [displayVal, setDisplayVal] = useState(value);
  const popAnim = useRef(new Animated.Value(0.85)).current;

  useEffect(() => {
    const numeric = parseFloat(value);
    const isFloat = String(value).includes('.');

    Animated.spring(popAnim, {
      toValue: 1,
      speed: 20,
      bounciness: 8,
      useNativeDriver: true
    }).start();

    if (isNaN(numeric)) {
      setDisplayVal(value);
      return;
    }

    let start = 0;
    const duration = 450;
    const startTime = Date.now();

    const tick = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = start + (numeric - start) * eased;

      setDisplayVal(isFloat ? current.toFixed(1) : Math.round(current));

      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        setDisplayVal(value);
      }
    };

    const raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, popAnim]);

  return (
    <Animated.Text style={[style, { transform: [{ scale: popAnim }] }]}>
      {displayVal}
      {suffix}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  pulseContainer: {
    alignItems: 'center',
    justifyContent: 'center'
  },
  pulseHalo: {
    position: 'absolute'
  },
  crossBox: {
    alignItems: 'center',
    justifyContent: 'center'
  },
  ecgWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  ecgHeart: {
    fontSize: 13,
    fontWeight: '900'
  },
  ecgLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7
  },
  ecgTrack: {
    flex: 1,
    height: 14,
    borderRadius: 7,
    overflow: 'hidden',
    justifyContent: 'center',
    position: 'relative',
    paddingHorizontal: 6
  },
  ecgPeaksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    opacity: 0.45
  },
  ecgSpikeShort: {
    width: 2,
    height: 5,
    borderRadius: 1
  },
  ecgSpikeTall: {
    width: 2.5,
    height: 11,
    borderRadius: 1
  },
  ecgSpikeDip: {
    width: 2,
    height: 8,
    borderRadius: 1,
    marginTop: 2
  },
  ecgBeam: {
    position: 'absolute',
    width: 30,
    height: 3,
    borderRadius: 2,
    opacity: 0.9
  }
});
