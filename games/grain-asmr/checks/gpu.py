"""Windows GPU Engine samples. Persist percentages only, no process identities."""
import ctypes as c,re
class Value(c.Structure):
    _fields_=[('status',c.c_ulong),('number',c.c_double)]
class Entry(c.Structure):
    _fields_=[('key',c.c_wchar_p),('value',Value)]
class GPU:
    def __init__(self,own):
        self.own=own
        self.dll=c.WinDLL('pdh')
        self.handle=c.c_void_p()
        self.counter=c.c_void_p()
        assert not self.dll.PdhOpenQueryW(None,0,c.byref(self.handle))
        assert not self.dll.PdhAddEnglishCounterW(self.handle,r'\GPU Engine(*)\Utilization Percentage',0,c.byref(self.counter))
        self.dll.PdhCollectQueryData(self.handle)
    def read(self):
        self.dll.PdhCollectQueryData(self.handle)
        size=c.c_ulong()
        count=c.c_ulong()
        get=self.dll.PdhGetFormattedCounterArrayW
        get(self.counter,512,c.byref(size),c.byref(count),None)
        buf=c.create_string_buffer(size.value)
        if get(self.counter,512,c.byref(size),c.byref(count),buf):return None
        result=[0.,0.]
        for row in (Entry*count.value).from_buffer(buf):
            if row.value.status not in (0,1) or not row.key.endswith('engtype_3D'):continue
            match=re.search(r'pid_(\d+)',row.key)
            if match:result[int(int(match[1]) not in self.own)]+=row.value.number
        return [round(v,2) for v in result]
    def close(self):
        self.dll.PdhCloseQuery(self.handle)

