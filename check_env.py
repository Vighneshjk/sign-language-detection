
import tensorflow as tf
import os
print("Num GPUs Available: ", len(tf.config.list_physical_devices('GPU')))
print("CPU: ", os.cpu_count())
