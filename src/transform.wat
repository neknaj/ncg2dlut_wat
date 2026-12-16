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

  (func (export "transform_lut") (param $lut i64) (param $t i32) (result i64)
    (local $row i32) (local $output i32) (local $shift i32) (local $result i64)
    (loop $rows
      (local.set $output (call $signals (i32.wrap_i64 (local.get $lut)) (local.get $t)))
      (local.set $shift (i32.mul (call $signals (local.get $row) (local.get $t)) (i32.const 4)))
      (local.set $result (i64.or (local.get $result)
        (i64.shl (i64.extend_i32_u (local.get $output)) (i64.extend_i32_u (local.get $shift)))))
      (local.set $lut (i64.shr_u (local.get $lut) (i64.const 4)))
      (local.set $row (i32.add (local.get $row) (i32.const 1)))
      (br_if $rows (i32.lt_u (local.get $row) (i32.const 16))))
    (local.get $result))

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
