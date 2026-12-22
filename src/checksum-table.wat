(module
  (import "env" "memory" (memory 1))
  ;; Keep the 16 KiB table private, including for shared input memory.
  (memory $table 1 1)
  (global $ready (mut i32) (i32.const 0))

  ;; Keep the first byte in the low bits while processing little-endian loads.
  (func $reverse (param $x i64) (result i64)
    (local.set $x (i64.or
      (i64.shl (i64.and (local.get $x) (i64.const 0x00ff00ff00ff00ff)) (i64.const 8))
      (i64.and (i64.shr_u (local.get $x) (i64.const 8)) (i64.const 0x00ff00ff00ff00ff))))
    (local.set $x (i64.or
      (i64.shl (i64.and (local.get $x) (i64.const 0x0000ffff0000ffff)) (i64.const 16))
      (i64.and (i64.shr_u (local.get $x) (i64.const 16)) (i64.const 0x0000ffff0000ffff))))
    (i64.rotl (local.get $x) (i64.const 32)))

  ;; T[k, b] is the byte-reversed CRC of byte b followed by k zero bytes.
  ;; Each of the eight slices holds 256 entries at a stride of 2048 bytes.
  (func $init
    (local $byte i32) (local $dest i32) (local $bits i32) (local $r i64)
    (loop $bytes
      (local.set $r (i64.shl (i64.extend_i32_u (local.get $byte)) (i64.const 56)))
      (local.set $dest (i32.shl (local.get $byte) (i32.const 3)))
      (loop $slices
        (local.set $bits (i32.const 8))
        (loop $bit
          (local.set $r (i64.xor (i64.shl (local.get $r) (i64.const 1))
            (select (i64.const 0x42f0e1eba9ea3693) (i64.const 0)
                    (i64.lt_s (local.get $r) (i64.const 0)))))
          (br_if $bit (local.tee $bits (i32.sub (local.get $bits) (i32.const 1)))))
        (i64.store $table (local.get $dest) (call $reverse (local.get $r)))
        (local.set $dest (i32.add (local.get $dest) (i32.const 2048)))
        (br_if $slices (i32.lt_u (local.get $dest) (i32.const 16384))))
      (local.set $byte (i32.add (local.get $byte) (i32.const 1)))
      (br_if $bytes (i32.lt_u (local.get $byte) (i32.const 256))))
    (global.set $ready (i32.const 1)))

  (func $slot (param $x i64) (result i32)
    (i32.shl (i32.and (i32.wrap_i64 (local.get $x)) (i32.const 255)) (i32.const 3)))

  (func (export "crc64_update") (param $crc i64) (param $p i32) (param $length i32) (result i64)
    (if (i32.eqz (global.get $ready)) (then (call $init)))
    (local.set $crc (call $reverse (local.get $crc)))
    ;; Consume eight bytes at a time. Byte 0 affects all eight steps,
    ;; byte 7 only the final step. Byte i selects slice 7-i at
    ;; ((crc >> (8*i)) & 255) * 8. Combine the shifts into one and
    ;; mask with 0x7f8 to get a byte offset without a call in the loop.
    (block $tail (loop $groups
      (br_if $tail (i32.lt_u (local.get $length) (i32.const 8)))
      (local.set $crc (i64.xor (local.get $crc) (i64.load (local.get $p))))
      (local.set $crc
        (i64.xor
          (i64.xor
            (i64.xor
              (i64.load $table offset=14336
                (i32.and (i32.shl (i32.wrap_i64 (local.get $crc)) (i32.const 3)) (i32.const 0x7f8)))
              (i64.load $table offset=12288
                (i32.and (i32.wrap_i64 (i64.shr_u (local.get $crc) (i64.const 5))) (i32.const 0x7f8))))
            (i64.xor
              (i64.load $table offset=10240
                (i32.and (i32.wrap_i64 (i64.shr_u (local.get $crc) (i64.const 13))) (i32.const 0x7f8)))
              (i64.load $table offset=8192
                (i32.and (i32.wrap_i64 (i64.shr_u (local.get $crc) (i64.const 21))) (i32.const 0x7f8)))))
          (i64.xor
            (i64.xor
              (i64.load $table offset=6144
                (i32.and (i32.wrap_i64 (i64.shr_u (local.get $crc) (i64.const 29))) (i32.const 0x7f8)))
              (i64.load $table offset=4096
                (i32.and (i32.wrap_i64 (i64.shr_u (local.get $crc) (i64.const 37))) (i32.const 0x7f8))))
            (i64.xor
              (i64.load $table offset=2048
                (i32.and (i32.wrap_i64 (i64.shr_u (local.get $crc) (i64.const 45))) (i32.const 0x7f8)))
              (i64.load $table offset=0
                (i32.and (i32.wrap_i64 (i64.shr_u (local.get $crc) (i64.const 53))) (i32.const 0x7f8)))))))
      (local.set $p (i32.add (local.get $p) (i32.const 8)))
      (local.set $length (i32.sub (local.get $length) (i32.const 8)))
      (br $groups)))
    ;; The last 0..7 bytes use T[0] without reading past the range.
    (block $done (loop $bytes
      (br_if $done (i32.eqz (local.get $length)))
      (local.set $crc (i64.xor
        (i64.shr_u (local.get $crc) (i64.const 8))
        (i64.load $table (call $slot (i64.xor
          (local.get $crc) (i64.load8_u (local.get $p)))))))
      (local.set $p (i32.add (local.get $p) (i32.const 1)))
      (local.set $length (i32.sub (local.get $length) (i32.const 1)))
      (br $bytes)))
    (call $reverse (local.get $crc))))
