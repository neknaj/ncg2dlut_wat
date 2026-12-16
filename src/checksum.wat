(module
  (import "env" "memory" (memory 1))
  (func (export "crc64_update") (param $crc i64) (param $p i32) (param $length i32) (result i64)
    (local $bits i32)
    (block $done (loop $bytes
      (br_if $done (i32.eqz (local.get $length)))
      (local.set $crc (i64.xor (local.get $crc)
        (i64.shl (i64.load8_u (local.get $p)) (i64.const 56))))
      (local.set $bits (i32.const 8))
      (loop $bit
        (local.set $crc (i64.xor (i64.shl (local.get $crc) (i64.const 1))
          (select (i64.const 0x42f0e1eba9ea3693) (i64.const 0)
                  (i64.lt_s (local.get $crc) (i64.const 0)))))
        (br_if $bit (local.tee $bits (i32.sub (local.get $bits) (i32.const 1)))))
      (local.set $p (i32.add (local.get $p) (i32.const 1)))
      (local.set $length (i32.sub (local.get $length) (i32.const 1)))
      (br $bytes)))
    (local.get $crc)))
