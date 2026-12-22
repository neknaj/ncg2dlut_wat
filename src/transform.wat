(module
  ;; Directions map to k + d for rotations and k - d for reflections.
  (func $direction (export "transform_direction") (param $d i32) (param $t i32) (result i32)
    (local $k i32)
    (local.set $k (i32.shr_u (i32.const 0x13203210) (i32.mul (local.get $t) (i32.const 4))))
    (if (i32.ge_u (local.get $t) (i32.const 4))
      (then (local.set $d (i32.sub (i32.const 0) (local.get $d)))))
    (i32.and (i32.add (local.get $k) (local.get $d)) (i32.const 3)))

  (func $signals (export "transform_signals") (param $bits i32) (param $t i32) (result i32)
    (local $dir i32) (local $result i32)
    (loop $directions
      (local.set $result (i32.or (local.get $result)
        (i32.shl (i32.and (local.get $bits) (i32.const 1))
                 (call $direction (local.get $dir) (local.get $t)))))
      (local.set $bits (i32.shr_u (local.get $bits) (i32.const 1)))
      (local.set $dir (i32.add (local.get $dir) (i32.const 1)))
      (br_if $directions (i32.lt_u (local.get $dir) (i32.const 4))))
    (local.get $result))

  ;; Swap each bit in mask with its partner d positions higher.
  (func $exchange (param $x i64) (param $mask i64) (param $d i64) (result i64)
    (local $diff i64)
    (local.set $diff (i64.and (local.get $mask)
      (i64.xor (local.get $x) (i64.shr_u (local.get $x) (local.get $d)))))
    (i64.xor (i64.xor (local.get $x) (local.get $diff))
      (i64.shl (local.get $diff) (local.get $d))))

  ;; A direction swap a < b permutes input rows and output columns.
  ;; Row mask: all nibbles with input a HIGH and b LOW, d = 4*(2^b-2^a).
  ;; Column mask: output a in each nibble, d = b-a.
  (func (export "transform_lut") (param $lut i64) (param $t i32) (result i64)
    (local $mask i32)
    (if (i64.eqz (local.get $lut)) (then (return (i64.const 0))))
    (local.set $mask (i32.shl (i32.const 1) (local.get $t)))
    ;; Flip source axes, then transpose, in the same order as transform_rect.
    (if (i32.and (local.get $mask) (i32.const 0x9c)) (then ;; right <-> left
      (local.set $lut (call $exchange (local.get $lut) (i64.const 0x00000000ff00ff00) (i64.const 24)))
      (local.set $lut (call $exchange (local.get $lut) (i64.const 0x2222222222222222) (i64.const 2)))))
    (if (i32.and (local.get $mask) (i32.const 0xa6)) (then ;; up <-> down
      (local.set $lut (call $exchange (local.get $lut) (i64.const 0x0000f0f00000f0f0) (i64.const 12)))
      (local.set $lut (call $exchange (local.get $lut) (i64.const 0x1111111111111111) (i64.const 2)))))
    (if (i32.and (local.get $mask) (i32.const 0xca)) (then ;; up <-> left, right <-> down
      (local.set $lut (call $exchange (local.get $lut) (i64.const 0x00000000f0f0f0f0) (i64.const 28)))
      (local.set $lut (call $exchange (local.get $lut) (i64.const 0x1111111111111111) (i64.const 3)))
      (local.set $lut (call $exchange (local.get $lut) (i64.const 0x0000ff000000ff00) (i64.const 8)))
      (local.set $lut (call $exchange (local.get $lut) (i64.const 0x2222222222222222) (i64.const 1)))))
    (local.get $lut))

  (func (export "inverse_transform") (param $t i32) (result i32)
    (select (i32.sub (i32.const 4) (local.get $t)) (local.get $t)
            (i32.and (local.get $t) (i32.lt_u (local.get $t) (i32.const 4)))))

  ;; Apply a first, then b. The image of up and parity determine the result.
  (func (export "compose_transform") (param $a i32) (param $b i32) (result i32)
    (local $up i32)
    (local.set $up (call $direction (call $direction (i32.const 0) (local.get $a)) (local.get $b)))
    (if (result i32) (i32.and (i32.xor (local.get $a) (local.get $b)) (i32.const 4))
      (then (i32.and (i32.const 7)
        (i32.shr_u (i32.const 0x6574) (i32.mul (local.get $up) (i32.const 4)))))
      (else (local.get $up)))))
