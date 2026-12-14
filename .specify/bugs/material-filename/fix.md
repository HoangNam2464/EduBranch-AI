# Material upload controller
Use node:buffer isUtf8 to validate candidate bytes before decoding filenames. Keep already decoded Unicode and invalid UTF-8 unchanged. Storage key generation, extension checks and existing records are unchanged.
