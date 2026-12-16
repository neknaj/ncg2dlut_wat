(module
  (func $spread (param $bits i32) (result i64)
    (local $row i32) (local $result i64)
    (loop $rows
      (local.set $result (i64.or (local.get $result)
        (i64.shl (i64.extend_i32_u (i32.and (local.get $bits) (i32.const 1)))
                 (i64.extend_i32_u (local.get $row)))))
      (local.set $bits (i32.shr_u (local.get $bits) (i32.const 1)))
      (local.set $row (i32.add (local.get $row) (i32.const 4)))
      (br_if $rows (i32.lt_u (local.get $row) (i32.const 64))))
    (local.get $result))

  (func (export "compose_lut") (param $u i32) (param $r i32) (param $d i32) (param $l i32) (result i64)
    (i64.or
      (i64.or (call $spread (local.get $u)) (i64.shl (call $spread (local.get $r)) (i64.const 1)))
      (i64.or (i64.shl (call $spread (local.get $d)) (i64.const 2))
              (i64.shl (call $spread (local.get $l)) (i64.const 3)))))

  (func (export "extract_function") (param $lut i64) (param $dir i32) (result i32)
    (local $result i32) (local $bit i32)
    (local.set $lut (i64.shr_u (local.get $lut) (i64.extend_i32_u (local.get $dir))))
    (loop $rows
      (local.set $result (i32.or (local.get $result)
        (i32.shl (i32.and (i32.wrap_i64 (local.get $lut)) (i32.const 1)) (local.get $bit))))
      (local.set $lut (i64.shr_u (local.get $lut) (i64.const 4)))
      (local.set $bit (i32.add (local.get $bit) (i32.const 1)))
      (br_if $rows (i32.lt_u (local.get $bit) (i32.const 16))))
    (local.get $result))

  (func (export "replace_function") (param $lut i64) (param $dir i32) (param $bits i32) (result i64)
    (local $shift i64)
    (local.set $shift (i64.extend_i32_u (local.get $dir)))
    (i64.or
      (i64.and (local.get $lut)
        (i64.xor (i64.const -1) (i64.shl (i64.const 0x1111111111111111) (local.get $shift))))
      (i64.shl (call $spread (local.get $bits)) (local.get $shift))))

  (func (export "lookup") (param $lut i64) (param $input i32) (result i32)
    (i32.and (i32.const 15) (i32.wrap_i64
      (i64.shr_u (local.get $lut) (i64.extend_i32_u (i32.mul (local.get $input) (i32.const 4)))))))

  (func (export "replace_output") (param $lut i64) (param $input i32) (param $output i32) (result i64)
    (local $shift i64)
    (local.set $shift (i64.extend_i32_u (i32.mul (local.get $input) (i32.const 4))))
    (i64.or
      (i64.and (local.get $lut) (i64.xor (i64.const -1) (i64.shl (i64.const 15) (local.get $shift))))
      (i64.shl (i64.extend_i32_u (i32.and (local.get $output) (i32.const 15))) (local.get $shift)))))
